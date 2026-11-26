import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteVisitorMessage,
  getContactAdminData,
  getVisitorMessage,
  saveContactMethods,
  validateContactMethods,
} from "../lib/contact-admin.ts";
import type { ContactMethod, VisitorMessage } from "../lib/contact-admin.ts";
import { CONTACT_METHOD_ICONS } from "../lib/contact-methods.ts";
import { ContactMethodIcon } from "../contact-method-icon.tsx";
import { AdminContactSkeleton, AdminMessageSkeleton } from "../skeletons.tsx";
import { useConfirm, useToast } from "../toast.tsx";
import { AdminIcon } from "./admin-icon.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "./query-client.ts";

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
  return status === "sent"
    ? "Notification sent"
    : status === "failed"
      ? "Notification failed"
      : "Notification pending";
}

export function AdminContactPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const contactQuery = useQuery({
    queryKey: adminQueryKeys.contact,
    queryFn: getContactAdminData,
  });
  const messages = contactQuery.data?.messages ?? [];
  const [methods, setMethods] = useState<ContactMethod[]>(
    () => contactQuery.data?.contactMethods ?? [],
  );
  const [savedMethods, setSavedMethods] = useState<ContactMethod[]>(
    () => contactQuery.data?.contactMethods ?? [],
  );
  const [errors, setErrors] = useState(new Map<string, string>());
  const loading = contactQuery.isPending;
  const loadFailed = contactQuery.isError && !contactQuery.data;
  const [savingMethods, setSavingMethods] = useState(false);
  const [busyMessageId, setBusyMessageId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [activeContactTab, setActiveContactTab] = useState("messages");
  const contactTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const methodsChanged =
    JSON.stringify(methods) !== JSON.stringify(savedMethods);
  useEffect(() => {
    if (!contactQuery.data || methodsChanged) return;
    setMethods(contactQuery.data.contactMethods);
    setSavedMethods(contactQuery.data.contactMethods);
  }, [contactQuery.data, methodsChanged]);
  const unreadCount = messages.filter((message) => !message.is_read).length;
  const handleContactTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      nextIndex = (index + 1) % 2;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = 1;
    } else {
      return;
    }
    event.preventDefault();
    setActiveContactTab(nextIndex === 0 ? "messages" : "methods");
    contactTabRefs.current[nextIndex]?.focus();
  };

  const dirtyValidation = useMemo(
    () => validateContactMethods(methods),
    [methods],
  );

  const updateMethod = (id: string, updates: Partial<ContactMethod>) => {
    setMethods((current) =>
      current.map((method) =>
        method.id === id ? { ...method, ...updates } : method,
      ),
    );
    setErrors(new Map());
    setNotice("");
    setError("");
  };

  const addMethod = () => {
    const id = crypto.randomUUID();
    setMethods((current) => [
      ...current,
      {
        id,
        label: "",
        method_type: "link",
        icon_key: "website",
        value: "",
        sort_order: current.length,
      },
    ]);
    setNotice("");
    setError("");
  };

  const removeMethod = async (method: ContactMethod) => {
    const saved = savedMethods.some(
      (savedMethod) => savedMethod.id === method.id,
    );
    if (
      saved &&
      !(await confirm(
        `Remove the “${method.label || "untitled"}” contact method?`,
      ))
    )
      return;
    setMethods((current) =>
      current
        .filter((item) => item.id !== method.id)
        .map((item, index) => ({ ...item, sort_order: index })),
    );
    setNotice("");
    setError("");
  };

  const reorderMethods = (fromId: string | null, toId: string) => {
    if (!fromId || !toId || fromId === toId) return;
    setMethods((current) => {
      const next = [...current];
      const fromIndex = next.findIndex((method) => method.id === fromId);
      const toIndex = next.findIndex((method) => method.id === toId);
      if (fromIndex < 0 || toIndex < 0) return current;
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next.map((method, index) => ({ ...method, sort_order: index }));
    });
    setNotice("");
  };

  const moveMethodByKey = (methodId: string, direction: number) => {
    const index = methods.findIndex((method) => method.id === methodId);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= methods.length) return;
    reorderMethods(methodId, methods[targetIndex].id);
    setNotice(
      `Draft order changed: ${methods[index].label || "Contact method"} is at position ${targetIndex + 1} of ${methods.length}. Save contact methods to apply it.`,
    );
  };

  const handleSaveMethods = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateContactMethods(methods);
    setErrors(validationErrors);
    setError("");
    setNotice("");
    if (validationErrors.size) {
      document
        .getElementById(`${validationErrors.keys().next().value}`)
        ?.focus();
      return;
    }
    setSavingMethods(true);
    try {
      const saved = await saveContactMethods(methods);
      setMethods(saved);
      setSavedMethods(saved);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.contact });
      toast("success", "Contact methods saved.");
    } catch (saveError) {
      toast(
        "error",
        saveError instanceof Error
          ? saveError.message
          : "Contact methods could not be saved.",
      );
    } finally {
      setSavingMethods(false);
    }
  };

  const handleDelete = async (message: VisitorMessage) => {
    if (
      !(await confirm(
        `Permanently delete the message from ${message.visitor_email}? This cannot be undone.`,
        "Delete message",
      ))
    )
      return;
    setBusyMessageId(message.id);
    setError("");
    setNotice("");
    try {
      await deleteVisitorMessage(message.id);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.contact });
      toast("success", "Message deleted.");
    } catch (deleteError) {
      toast(
        "error",
        deleteError instanceof Error
          ? deleteError.message
          : "The message could not be deleted.",
      );
    } finally {
      setBusyMessageId(null);
    }
  };

  return (
    <>
      {error && (
        <p className="text-error mt-0 mb-4" role="alert">
          {error}
        </p>
      )}
      {contactQuery.isError && contactQuery.data && (
        <p className="text-error mt-0 mb-4" role="status">
          Could not refresh contact data.{" "}
          <button
            className="border-0 bg-transparent p-0 font-mono text-accent underline cursor-pointer"
            type="button"
            onClick={() => void contactQuery.refetch()}
          >
            Retry refresh
          </button>
        </p>
      )}
      {notice && (
        <p
          className="m-0 mb-4 rounded-[4px] border border-border bg-[color-mix(in_srgb,var(--color-success)_13%,var(--color-surface))] p-3 text-text"
          role="status"
        >
          {notice}
        </p>
      )}
      {loading ? (
        <AdminContactSkeleton />
      ) : loadFailed ? (
        <div className="grid justify-items-start gap-3" role="alert">
          <p className="m-0 text-error">
            {contactQuery.error instanceof Error
              ? contactQuery.error.message
              : "Contact data could not be loaded."}
          </p>
          <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => void contactQuery.refetch()}
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="admin-contact-page grid gap-5 max-w-5xl">
          <div
            className="admin-contact-tabs flex flex-wrap gap-[0.35rem] border-b border-border"
            role="tablist"
            aria-label="Contact sections"
          >
            <button
              ref={(node) => {
                contactTabRefs.current[0] = node;
              }}
              aria-label={
                unreadCount ? `Messages, ${unreadCount} unread` : "Messages"
              }
              id="contact-tab-messages"
              className="inline-flex min-h-[44px] items-center gap-2 px-[0.85rem] py-[0.55rem] border-x-0 border-t-0 border-b-2 border-b-transparent bg-transparent text-muted [font:inherit] cursor-pointer [&[aria-selected=true]]:border-b-accent [&[aria-selected=true]]:text-accent [&:hover:not([aria-selected=true])]:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]"
              type="button"
              role="tab"
              aria-selected={activeContactTab === "messages"}
              aria-controls="contact-panel-messages"
              tabIndex={activeContactTab === "messages" ? 0 : -1}
              onClick={() => setActiveContactTab("messages")}
              onKeyDown={(event) => handleContactTabKeyDown(event, 0)}
            >
              Messages
              {unreadCount > 0 && (
                <span
                  className="inline-grid min-w-[1.35rem] min-h-[1.35rem] place-items-center px-1 rounded-full bg-[var(--color-surface-raised,var(--color-bg))] text-text text-xs leading-none"
                  aria-hidden="true"
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              ref={(node) => {
                contactTabRefs.current[1] = node;
              }}
              id="contact-tab-methods"
              className="inline-flex min-h-[44px] items-center gap-2 px-[0.85rem] py-[0.55rem] border-x-0 border-t-0 border-b-2 border-b-transparent bg-transparent text-muted [font:inherit] cursor-pointer [&[aria-selected=true]]:border-b-accent [&[aria-selected=true]]:text-accent [&:hover:not([aria-selected=true])]:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]"
              type="button"
              role="tab"
              aria-selected={activeContactTab === "methods"}
              aria-controls="contact-panel-methods"
              tabIndex={activeContactTab === "methods" ? 0 : -1}
              onClick={() => setActiveContactTab("methods")}
              onKeyDown={(event) => handleContactTabKeyDown(event, 1)}
            >
              Contact Methods
            </button>
          </div>
          <div
            className=""
            id="contact-panel-messages"
            role="tabpanel"
            aria-labelledby="contact-tab-messages"
            tabIndex={0}
            hidden={activeContactTab !== "messages"}
          >
            <section aria-labelledby="contact-messages-title">
              <h2
                className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl"
                id="contact-messages-title"
              >
                Messages
              </h2>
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
                        <span
                          className={`text-muted text-[0.85rem]${message.notification_status === "failed" ? " text-error" : ""}`}
                        >
                          {notificationLabel(message.notification_status)}
                        </span>
                      </Link>
                      <div className="flex flex-wrap items-center justify-end gap-[0.6rem]">
                        <button
                          className="inline-flex min-h-10 items-center justify-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-error)_40%,var(--color-border))] bg-transparent px-3 font-mono text-sm text-muted hover:border-error hover:text-error hover:bg-[color-mix(in_srgb,var(--color-error)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                          type="button"
                          aria-label={`Delete message from ${message.visitor_email}`}
                          title="Delete message"
                          disabled={busyMessageId === message.id}
                          onClick={() => void handleDelete(message)}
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
          <div
            className=""
            id="contact-panel-methods"
            role="tabpanel"
            aria-labelledby="contact-tab-methods"
            tabIndex={0}
            hidden={activeContactTab !== "methods"}
          >
            <section aria-labelledby="contact-methods-title">
              <form onSubmit={handleSaveMethods} noValidate>
                {methods.length === 0 ? (
                  <p className="text-error mt-0 mb-4" role="alert">
                    The required Email contact method could not be found. Reload
                    or contact support.
                  </p>
                ) : (
                  <>
                    <ul
                      className="grid grid-cols-1 gap-3 m-0 p-0 list-none md:grid-cols-2 lg:grid-cols-3"
                      aria-describedby="contact-method-order-help"
                    >
                      {methods.map((method) => (
                        <li
                          className={`grid content-start gap-3 min-w-0 p-[0.85rem] border border-border rounded-[4px] bg-bg cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]${draggedId === method.id ? " opacity-[0.55]" : ""}`}
                          key={method.id}
                          data-method-id={method.id}
                          draggable="true"
                          tabIndex={0}
                          aria-label={`Contact method ${method.label || "untitled"}, position ${methods.indexOf(method) + 1} of ${methods.length}. Use the up or down arrow key to reorder.`}
                          aria-keyshortcuts="ArrowUp ArrowDown"
                          title="Drag card to reorder, or focus and use the arrow keys"
                          onDragStart={(event) => {
                            if ((event.target as HTMLElement).closest("input, button, [role=combobox]")) {
                              event.preventDefault();
                              return;
                            }
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", method.id);
                            setDraggedId(method.id);
                          }}
                          onDragEnd={() => setDraggedId(null)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => {
                            event.preventDefault();
                            reorderMethods(draggedId ?? event.dataTransfer.getData("text/plain"), method.id);
                            setDraggedId(null);
                          }}
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                            event.preventDefault();
                            moveMethodByKey(method.id, event.key === "ArrowUp" ? -1 : 1);
                          }}
                        >
                          <div className="grid gap-3 min-w-0 [&_input]:w-full [&_input]:min-h-[44px] [&_input]:px-[0.7rem] [&_input]:py-[0.55rem] [&_input]:border [&_input]:border-control-border [&_input]:rounded-[4px] [&_input]:bg-surface [&_input]:text-text [&_input]:[font:inherit] [&_select]:w-full [&_select]:min-h-[44px] [&_select]:px-[0.7rem] [&_select]:py-[0.55rem] [&_select]:border [&_select]:border-control-border [&_select]:rounded-[4px] [&_select]:bg-surface [&_select]:text-text [&_select]:[font:inherit]">
                            <label className="grid content-start gap-[0.35rem] min-w-0 font-mono text-[0.9rem]">
                              <span>Label</span>
                              <input
                                className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                                id={`${method.id}-label`}
                                value={method.label}
                                onChange={(event) =>
                                  updateMethod(method.id, {
                                    label: event.target.value,
                                  })
                                }
                                aria-invalid={errors.has(`${method.id}-label`)}
                                aria-describedby={
                                  errors.has(`${method.id}-label`)
                                    ? `${method.id}-label-error`
                                    : undefined
                                }
                              />
                              {errors.has(`${method.id}-label`) && (
                                <span
                                  id={`${method.id}-label-error`}
                                  className="text-error text-[0.9rem]"
                                >
                                  {errors.get(`${method.id}-label`)}
                                </span>
                              )}
                            </label>
                            <label className="grid content-start gap-[0.35rem] min-w-0 font-mono text-[0.9rem]">
                              <span id={`${method.id}-icon-label`}>Icon</span>
                              {method.method_type === "email" ? (
                                <span className="inline-flex min-h-[44px] items-center text-text" role="img" aria-label="Email logo">
                                  <ContactMethodIcon icon="email" className="size-6" />
                                </span>
                              ) : (
                                <div
                                  id={`${method.id}-icon`}
                                  className={`grid grid-cols-6 gap-1 rounded-[4px] border bg-surface p-1${errors.has(`${method.id}-icon`) ? " border-error" : " border-control-border"}`}
                                  role="radiogroup"
                                  aria-labelledby={`${method.id}-icon-label`}
                                  aria-invalid={errors.has(`${method.id}-icon`) || undefined}
                                  aria-describedby={errors.has(`${method.id}-icon`) ? `${method.id}-icon-error` : undefined}
                                >
                                  {CONTACT_METHOD_ICONS.map((icon, index) => (
                                    <button
                                      key={icon.value}
                                      className={`grid min-h-10 min-w-0 place-items-center rounded-[3px] border-2 text-text hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]${method.icon_key === icon.value ? " border-accent bg-[color-mix(in_srgb,var(--color-accent)_16%,var(--color-surface))] text-accent" : " border-transparent bg-transparent"}`}
                                      type="button"
                                      role="radio"
                                      aria-label={icon.label}
                                      aria-checked={method.icon_key === icon.value}
                                      title={icon.label}
                                      tabIndex={method.icon_key === icon.value ? 0 : -1}
                                      onClick={() => updateMethod(method.id, { icon_key: icon.value })}
                                      onKeyDown={(event) => {
                                        if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) return;
                                        event.preventDefault();
                                        const next = event.key === "Home"
                                          ? 0
                                          : event.key === "End"
                                            ? CONTACT_METHOD_ICONS.length - 1
                                            : (index + (["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1) + CONTACT_METHOD_ICONS.length) % CONTACT_METHOD_ICONS.length;
                                        const nextIcon = CONTACT_METHOD_ICONS[next];
                                        updateMethod(method.id, { icon_key: nextIcon.value });
                                        event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
                                      }}
                                    >
                                      <ContactMethodIcon icon={icon.value} className="size-5" />
                                    </button>
                                  ))}
                                </div>
                              )}
                              {errors.has(`${method.id}-icon`) && (
                                <span
                                  id={`${method.id}-icon-error`}
                                  className="text-error text-[0.9rem]"
                                >
                                  {errors.get(`${method.id}-icon`)}
                                </span>
                              )}
                            </label>
                            <label className="grid content-start gap-[0.35rem] min-w-0 font-mono text-[0.9rem]">
                              <span>
                                {method.method_type === "email"
                                  ? "Email address"
                                  : method.icon_key === "phone"
                                    ? "Phone number"
                                    : "URL"}
                              </span>
                              <input
                                className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                                id={`${method.id}-value`}
                                type={
                                  method.method_type === "email"
                                    ? "email"
                                    : method.icon_key === "phone"
                                      ? "tel"
                                      : "url"
                                }
                                value={method.value}
                                placeholder={
                                  method.method_type === "email"
                                    ? "you@example.com"
                                    : method.icon_key === "phone"
                                      ? "+1 555 123 4567"
                                      : "https://…"
                                }
                                onChange={(event) =>
                                  updateMethod(method.id, {
                                    value: event.target.value,
                                  })
                                }
                                aria-invalid={errors.has(`${method.id}-value`)}
                                aria-describedby={
                                  errors.has(`${method.id}-value`)
                                    ? `${method.id}-value-error`
                                    : undefined
                                }
                              />
                              {errors.has(`${method.id}-value`) && (
                                <span
                                  id={`${method.id}-value-error`}
                                  className="text-error text-[0.9rem]"
                                >
                                  {errors.get(`${method.id}-value`)}
                                </span>
                              )}
                            </label>
                          </div>
                          <div className="flex justify-center">
                            {method.method_type === "link" && (
                              <button
                                className="min-h-10 justify-self-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-error)_40%,var(--color-border))] bg-transparent px-3 font-mono text-sm text-muted hover:border-error hover:text-error hover:bg-[color-mix(in_srgb,var(--color-error)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                                type="button"
                                aria-label={`Remove ${method.label || "contact method"}`}
                                title="Remove contact method"
                                onClick={() => removeMethod(method)}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                      <li className="min-w-0">
                        <button
                          className="grid h-full min-h-[12rem] w-full place-items-center rounded-[4px] border border-dashed border-accent bg-transparent text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_6%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                          type="button"
                          aria-label="Add contact method"
                          title="Add contact method"
                          onClick={addMethod}
                        >
                          <AdminIcon name="plus" className="size-9" />
                        </button>
                      </li>
                    </ul>
                  </>
                )}
                {errors.get("email-method") && (
                  <p
                    className="text-error text-[0.9rem] mt-0 mb-4"
                    role="alert"
                  >
                    {errors.get("email-method")}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-[0.6rem] mt-4 max-[640px]:items-stretch max-[640px]:flex-col max-[640px]:[&>button[type=submit]]:w-full">
                  <button
                    className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-3 bg-accent text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                    type="submit"
                    disabled={
                      savingMethods ||
                      !methodsChanged ||
                      dirtyValidation.size > 0
                    }
                  >
                    {savingMethods ? "Saving…" : "Save contact methods"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      )}
    </>
  );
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
            <p className="m-0 text-muted text-[0.85rem]">
              {notificationLabel(message.notification_status)}
            </p>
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
