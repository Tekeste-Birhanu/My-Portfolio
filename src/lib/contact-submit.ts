import { supabase } from './supabase.ts';

export async function submitContactMessage(visitorEmail: string, message: string): Promise<void> {
  if (!supabase) throw new Error('The contact form is unavailable until Supabase is configured.');
  const { data, error } = await supabase.functions.invoke('submit-contact', {
    body: { visitorEmail, message },
  });
  if (error) {
    const response = error.context instanceof Response ? error.context : null;
    if (response?.status === 429) throw new Error('CONTACT_RATE_LIMITED');
    throw new Error('Your message could not be sent. Please try again.');
  }
  if (data?.success !== true) {
    throw new Error('Your message could not be sent. Please try again.');
  }
}
