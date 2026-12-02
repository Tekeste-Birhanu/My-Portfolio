import { useState } from "react";
import type { FormEvent } from "react";
import { useToast } from "../../shared/components/Toast.tsx";
import { ContactMethodIcon } from "../../shared/components/ContactMethodIcon.tsx";
import type { PublicContactMethod } from "../../types/content.ts";
import { formatContactMethodLabel } from "../display-labels.ts";
import { SectionLoadError } from "../home/SectionLoadError.tsx";
import { Reveal } from "../home/Reveal.tsx";
import { PublicContactSkeleton } from "../../shared/components/Skeletons.tsx";

interface ContactSectionProps {
  methods: PublicContactMethod[];
  methodsLoading: boolean;
  methodsError: unknown;
  methodsAvailable: boolean;
  onRetryMethods: () => void;
}
type ContactFieldErrors = Partial<Record<"email" | "message", string>>;

export function ContactSection({
  methods,
  methodsLoading,
  methodsError,
  methodsAvailable,
  onRetryMethods,
}: ContactSectionProps) {
  const [visitorEmail, setVisitorEmail] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const emailMethod = methods.find((method) => method.icon === "email");
  const fallbackEmail = emailMethod?.href.startsWith("mailto:")
    ? emailMethod.href.slice(7)
    : "";
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = visitorEmail.trim();
    const normalizedMessage = message.trim();
    const nextErrors: ContactFieldErrors = {};
    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      nextErrors.email = "Enter a valid email address (up to 254 characters).";
    }
    const messageLength = Array.from(normalizedMessage).length;
    if (!normalizedMessage) nextErrors.message = "Enter a message.";
    else if (messageLength > 5000)
      nextErrors.message = "Keep your message to 5,000 characters or fewer.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document
        .getElementById(nextErrors.email ? "contact-email" : "contact-message")
        ?.focus();
      return;
    }

    setSending(true);
    try {
      const { submitContactMessage } = await import("../../lib/contact-submit.ts");
      await submitContactMessage(normalizedEmail, normalizedMessage);
      setVisitorEmail("");
      setMessage("");
      setFieldErrors({});
      toast(
        "success",
        "Your message has been saved. Thank you for reaching out.",
      );
    } catch (error) {
      if (error instanceof Error && error.message === "CONTACT_RATE_LIMITED") {
        toast(
          "error",
          "Several messages were sent recently. Please wait before trying again.",
        );
        return;
      }
      toast(
        "error",
        fallbackEmail
          ? `Your message could not be saved. Please try again or email ${fallbackEmail} instead.`
          : "Your message could not be saved. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-stretch gap-6 min-[768px]:grid-cols-2">
      <Reveal
        as="section"
        delay={0}
        className="grid h-full min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4"
        aria-label="Contact methods"
      >
        {methodsLoading ? (
          <PublicContactSkeleton />
        ) : methodsError && !methodsAvailable ? (
          <SectionLoadError label="Contact details" onRetry={onRetryMethods} />
        ) : methods.length ? (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-x-6 gap-y-3 p-0">
            {methods.map((method) => (
              <li
                className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] grid-rows-[auto_auto] items-start gap-x-[0.65rem] gap-y-[0.15rem] py-[0.35rem]"
                key={method.id}
              >
                <span className="col-start-1 row-span-2 mt-[0.15rem] inline-grid h-[2.75rem] w-[2.75rem] place-items-center rounded-full border border-[color-mix(in_srgb,var(--color-accent)_28%,var(--color-border))] bg-[color-mix(in_srgb,var(--color-accent)_7%,var(--color-surface))] text-accent">
                  <ContactMethodIcon icon={method.icon} />
                </span>
                <span className="font-semibold">
                  {formatContactMethodLabel(method.label)}
                </span>
                <a
                  className="col-start-2 inline-flex min-h-11 min-w-0 items-center [overflow-wrap:anywhere] text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                  href={method.href}
                  target={method.href.startsWith("http") ? "_blank" : undefined}
                  rel={
                    method.href.startsWith("http") ? "noreferrer" : undefined
                  }
                >
                  {method.value}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 border-t border-border py-4 text-muted mb-4">
            Contact details aren’t available yet.
          </p>
        )}
      </Reveal>
      <Reveal
        as="section"
        delay={100}
        className="grid h-full min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4"
        aria-labelledby="contact-form-title"
      >
        <h3
          className="m-0 text-[1.1rem] font-mono font-medium leading-[1.25] text-text"
          id="contact-form-title"
        >
          Send a message
        </h3>
        <form
          className="grid gap-[0.55rem]"
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
        >
          <label
            className="mt-[0.3rem] font-mono text-[0.9rem]"
            htmlFor="contact-email"
          >
            Your email
          </label>
          <input
            id="contact-email"
            className="min-h-11 min-w-0 w-full rounded-[4px] border border-control-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={visitorEmail}
            required
            disabled={sending}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "contact-email-error" : undefined
            }
            onChange={(event) => {
              setVisitorEmail(event.target.value);
              setFieldErrors((current) => ({ ...current, email: "" }));
            }}
          />
          {fieldErrors.email && (
            <p
              className="m-0 text-[0.9rem] text-error"
              id="contact-email-error"
            >
              {fieldErrors.email}
            </p>
          )}
          <label
            className="mt-[0.3rem] font-mono text-[0.9rem]"
            htmlFor="contact-message"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            className="min-h-28 min-w-0 w-full resize-y rounded-[4px] border border-control-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            rows={4}
            value={message}
            required
            disabled={sending}
            aria-invalid={Boolean(fieldErrors.message)}
            aria-describedby={
              fieldErrors.message
                ? "contact-message-error"
                : "contact-message-count"
            }
            onChange={(event) => {
              setMessage(event.target.value);
              setFieldErrors((current) => ({ ...current, message: "" }));
            }}
          />
          {fieldErrors.message && (
            <p
              className="m-0 text-[0.9rem] text-error"
              id="contact-message-error"
            >
              {fieldErrors.message}
            </p>
          )}
          <p
            className="m-0 justify-self-end text-sm text-muted"
            id="contact-message-count"
          >
            {Array.from(message).length} / 5,000
          </p>
          <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-[0.35rem] justify-self-center bg-accent text-on-accent no-underline hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="submit"
            disabled={sending}
          >
            {sending ? "Sending…" : "Send message"}
          </button>
        </form>
      </Reveal>
    </div>
  );
}
