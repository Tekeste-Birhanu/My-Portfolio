import { withSupabase } from 'npm:@supabase/server@1';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { getClientIp, readBoundedJson, validateContactInput } from './validation.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
  });
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value);
}

function getSafeDatabaseErrorKind(message: unknown) {
  if (typeof message !== 'string') return 'unknown';
  const normalized = message.toLowerCase();
  if (normalized.includes('permission denied for schema')) return 'schema_permission_denied';
  if (normalized.includes('permission denied for table')) return 'table_permission_denied';
  if (normalized.includes('permission denied for function')) return 'function_permission_denied';
  if (normalized.includes('row-level security')) return 'rls_policy_rejected';
  if (normalized.includes('permission denied')) return 'permission_denied';
  return 'other_or_unknown';
}

async function updateNotificationStatus(
  supabase: SupabaseClient,
  messageId: string,
  status: 'sent' | 'failed',
) {
  const { error } = await supabase.from('visitor_messages').update({
      notification_status: status,
      notification_attempted_at: new Date().toISOString(),
    }).eq('id', messageId);
  if (error) throw new Error(`Notification status update failed (${error.code ?? 'unknown'}).`);
}

async function sendNotification(
  supabase: SupabaseClient,
  brevoApiKey: string,
  senderEmail: string,
  senderName: string,
  visitorEmail: string,
  messageBody: string,
) {
  const { data: recipient, error: recipientError } = await supabase
    .from('contact_methods')
    .select('value')
    .eq('method_type', 'email')
    .limit(1)
    .maybeSingle();
  if (recipientError) throw new Error(`Contact email lookup failed (${recipientError.code ?? 'unknown'}).`);

  const recipientEmail = typeof recipient?.value === 'string'
    ? recipient.value.trim()
    : '';
  if (!recipientEmail || !isValidEmail(recipientEmail)) throw new Error('The public contact email is not configured.');

  const brevoResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': brevoApiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: [{ email: recipientEmail }],
      replyTo: { email: visitorEmail },
      subject: 'New message from your portfolio',
      textContent: `You received a new message through your portfolio contact form.\n\nFrom: ${visitorEmail}\n\n${messageBody}`,
    }),
  });
  if (!brevoResponse.ok) throw new Error(`Brevo notification failed (${brevoResponse.status}).`);
}

Deno.serve(withSupabase({ auth: 'none', cors: { headers: corsHeaders } }, async (request, { supabaseAdmin }) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Use POST to submit a message.' }, 405);

  const parsedBody = await readBoundedJson(request);
  if (!parsedBody.ok) {
    return parsedBody.reason === 'too_large'
      ? jsonResponse({ error: 'The request is too large.' }, 413)
      : jsonResponse({ error: 'Send a valid email address and message.' }, 400);
  }

  const validated = validateContactInput(parsedBody.value);
  if (!validated.ok) {
    return jsonResponse({ error: 'Enter a valid email address and a message of up to 5,000 characters.' }, 400);
  }
  const { visitorEmail, messageBody } = validated.value;

  const clientIp = getClientIp(request);
  if (!clientIp) {
    return jsonResponse({ error: 'The contact service is temporarily unavailable.' }, 503);
  }

  const { data: retryAfterSeconds, error: rateLimitError } = await supabaseAdmin
    .rpc('consume_contact_submission_limit', { p_client_ip: clientIp });
  if (rateLimitError) {
    console.error(`Contact rate limit check failed (${rateLimitError.code ?? 'unknown'}).`);
    return jsonResponse({ error: 'The contact service is temporarily unavailable.' }, 503);
  }
  if (retryAfterSeconds > 0) {
    return jsonResponse(
      { error: 'Too many messages were sent recently. Please wait before trying again.' },
      429,
      { 'Retry-After': String(retryAfterSeconds) },
    );
  }

  const brevoApiKey = Deno.env.get('BREVO_API_KEY');
  const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL');
  const senderName = Deno.env.get('BREVO_SENDER_NAME') || 'Developer Portfolio';
  let savedMessage: { id?: string } | null = null;
  try {
    const { data, error } = await supabaseAdmin
      .from('visitor_messages')
      .insert({ visitor_email: visitorEmail, message_body: messageBody })
      .select('id')
      .single();
    if (error) {
      const databaseCode = typeof error.code === 'string' && /^[A-Z0-9]+$/u.test(error.code)
        ? error.code
        : 'unknown';
      console.error(
        `Contact message save failed (db_code=${databaseCode}; db_error=${getSafeDatabaseErrorKind(error.message)}).`,
      );
      return jsonResponse({ error: 'Your message could not be saved. Please try again.' }, 500);
    }
    savedMessage = data;
  } catch (error) {
    console.error(`Contact message save request failed (${error instanceof Error ? error.name : 'unknown error'}).`);
    return jsonResponse({ error: 'Your message could not be saved. Please try again.' }, 500);
  }

  if (!savedMessage?.id) {
    console.error('Contact message save returned no message ID.');
    return jsonResponse({ error: 'Your message could not be saved. Please try again.' }, 500);
  }

  let notificationStatus: 'sent' | 'failed' = 'sent';
  try {
    if (!brevoApiKey || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(senderEmail)) {
      throw new Error('Brevo notification configuration is incomplete.');
    }
    await sendNotification(supabaseAdmin, brevoApiKey, senderEmail, senderName, visitorEmail, messageBody);
  } catch (error) {
    notificationStatus = 'failed';
    console.error(`Contact notification failed (${error instanceof Error ? error.message : 'unknown error'}).`);
  }

  try {
    await updateNotificationStatus(supabaseAdmin, savedMessage.id, notificationStatus);
  } catch (error) {
    console.error(`Contact notification status could not be recorded (${error instanceof Error ? error.message : 'unknown error'}).`);
  }

  return jsonResponse({ success: true });
}));
