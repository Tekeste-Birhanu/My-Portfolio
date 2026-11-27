import { Link } from "react-router-dom";
import type { VisitorMessage } from "../../lib/contact-admin.ts";

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});
function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : dateFormatter.format(date);
}
function notificationLabel(status: string) {
  return status === "failed" ? "Notification failed" : "Notification pending";
}

export function MessageListPanel({
  messages,
  active,
  busyMessageId,
  onDelete,
}: {
  messages: VisitorMessage[];
  active: boolean;
  busyMessageId: string | null;
  onDelete: (message: VisitorMessage) => void;
}) {
  return (
    <div
      className=""
      id="contact-panel-messages"
      role="tabpanel"
      aria-labelledby="contact-tab-messages"
      tabIndex={0}
      hidden={!active}
    >
      <section aria-labelledby="contact-messages-title">
        {messages.length === 0 ? (
          <p className="mt-8 border-t border-border py-4 text-muted mb-4">
            No messages.
          </p>
        ) : (
          <ul className="grid gap-3 m-0 p-0 list-none">
            {messages.map((message) => (
              <li
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-[0.65rem] min-w-0 p-[0.85rem] border border-border rounded-[4px] bg-bg${message.is_read ? "" : " border-l-[3px] border-l-accent"}`}
                key={message.id}
              >
                <Link
                  className="grid gap-[0.3rem] min-w-0 text-text no-underline underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                  to={`/admin/contact/${message.id}`}
                >
                  <span className="flex items-center justify-between gap-3 [&_strong]:[overflow-wrap:anywhere] [&_time]:[overflow-wrap:anywhere] max-[640px]:items-start max-[640px]:flex-col max-[640px]:gap-[0.1rem]">
                    <strong>{message.visitor_email}</strong>
                    <time dateTime={message.created_at}>
                      {formatDate(message.created_at)}
                    </time>
                  </span>
                  <span className="line-clamp-2 overflow-hidden text-muted [overflow-wrap:anywhere]">
                    {message.message_body}
                  </span>
                  {message.notification_status !== "sent" && (
                    <span
                      className={`text-muted text-[0.85rem]${message.notification_status === "failed" ? " text-error" : ""}`}
                    >
                      {notificationLabel(message.notification_status)}
                    </span>
                  )}
                </Link>
                <div className="flex flex-wrap items-center justify-end gap-[0.6rem]">
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-error)_40%,var(--color-border))] bg-transparent px-3 font-mono text-sm text-muted hover:border-error hover:text-error hover:bg-[color-mix(in_srgb,var(--color-error)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                    type="button"
                    aria-label={`Delete message from ${message.visitor_email}`}
                    title="Delete message"
                    disabled={busyMessageId === message.id}
                    onClick={() => void onDelete(message)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
