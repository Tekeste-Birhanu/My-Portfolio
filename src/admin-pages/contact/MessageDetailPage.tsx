import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteVisitorMessage,
  getVisitorMessage,
} from "../../lib/contact-admin.ts";
import { AdminMessageSkeleton } from "../../shared/components/Skeletons.tsx";
import { useConfirm, useToast } from "../../shared/components/Toast.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "../shared/query-client.ts";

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

export function AdminMessageDetailPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const { messageId } = useParams();
  const navigate = useNavigate();
  const messageQuery = useQuery({
    queryKey: adminQueryKeys.message(messageId),
    enabled: Boolean(messageId),
    queryFn: () =>
      messageId ? getVisitorMessage(messageId) : Promise.resolve(null),
  });
  const message = messageQuery.data ?? null;
  const loading = messageQuery.isPending;
  const missing = messageQuery.isSuccess && !message;
  const error =
    messageQuery.error instanceof Error ? messageQuery.error.message : "";
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    if (
      !message ||
      !(await confirm(
        `Permanently delete the message from ${message.visitor_email}? This cannot be undone.`,
        "Delete message",
      ))
    )
      return;
    setBusy(true);
    try {
      await deleteVisitorMessage(message.id);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.contact });
      await queryClient.removeQueries({
        queryKey: adminQueryKeys.message(messageId),
      });
      navigate("/admin/contact", { replace: true });
    } catch (deleteError) {
      toast(
        "error",
        deleteError instanceof Error
          ? deleteError.message
          : "The message could not be deleted.",
      );
      setBusy(false);
    }
  };

  return (
    <>
      <Link
        className="admin-editor-back text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        to="/admin/contact"
      >
        ← Contact
      </Link>
      {error && (
        <p className="text-error mt-0 mb-4" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <AdminMessageSkeleton />
      ) : missing ? (
        <p className="mt-8 border-t border-border py-4 text-muted mb-4">
          This message is no longer available.
        </p>
      ) : error ? (
        <button
          className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          onClick={() => void messageQuery.refetch()}
        >
          Retry
        </button>
      ) : (
        message && (
          <article className="grid gap-4 max-w-5xl rounded-[4px] border border-border bg-surface p-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-[1_1_18rem] min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 [&>time]:text-muted [&>time]:text-[0.85rem] [&>time]:[overflow-wrap:anywhere] [&>a]:[overflow-wrap:anywhere]">
                <a
                  className="text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                  href={`mailto:${message.visitor_email}`}
                >
                  {message.visitor_email}
                </a>
                <time dateTime={message.created_at}>
                  {formatDate(message.created_at)}
                </time>
              </div>
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-error)_40%,var(--color-border))] bg-transparent px-3 font-mono text-sm text-muted hover:border-error hover:text-error hover:bg-[color-mix(in_srgb,var(--color-error)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                type="button"
                aria-label="Delete message"
                title="Delete message"
                disabled={busy}
                onClick={() => void handleDelete()}
              >
                Delete
              </button>
            </header>
            {message.notification_status !== "sent" && (
              <p className="m-0 text-muted text-[0.85rem]">
                {notificationLabel(message.notification_status)}
              </p>
            )}
            {message.notification_status === "failed" && (
              <p className="m-0 text-error" role="status">
                The message was saved, but its email notification failed.
              </p>
            )}
            <p className="m-0 py-3 border-y border-border whitespace-pre-wrap [overflow-wrap:anywhere]">
              {message.message_body}
            </p>
          </article>
        )
      )}
    </>
  );
}
