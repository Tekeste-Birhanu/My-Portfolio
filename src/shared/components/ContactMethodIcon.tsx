import type { ReactNode } from "react";
import type { PublicContactMethod } from "../../types/content.ts";

export type ContactMethodIconName = PublicContactMethod["icon"];

export function ContactMethodIcon({ icon, className = "block h-[1.65rem] w-[1.65rem]" }: { icon: ContactMethodIconName; className?: string }) {
  const shape = (
    {
      email: (
        <>
          <rect
            x="3"
            y="5"
            width="18"
            height="14"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="m4 7 8 6 8-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </>
      ),
      phone: (
        <path
          d="M7.2 3.5h2.4l1.2 4.1-1.8 1.5a15 15 0 0 0 5.9 5.9l1.5-1.8 4.1 1.2v2.4a2 2 0 0 1-2.2 2A17 17 0 0 1 5.2 5.7a2 2 0 0 1 2-2.2Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      ),
      website: (
        <>
          <circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M3.5 12h17M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </>
      ),
      github: (
        <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.13.68-3.8-1.33-3.8-1.33-.52-1.3-1.26-1.65-1.26-1.65-1.03-.71.08-.7.08-.7 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.63 1.23 3.28.94.1-.73.4-1.23.71-1.51-2.5-.29-5.12-1.26-5.12-5.59 0-1.24.44-2.24 1.17-3.03-.12-.29-.51-1.44.11-2.99 0 0 .95-.31 3.09 1.16a10.7 10.7 0 0 1 5.62 0c2.14-1.47 3.08-1.16 3.08-1.16.62 1.55.23 2.7.12 2.99.72.79 1.16 1.79 1.16 3.03 0 4.34-2.63 5.29-5.15 5.57.4.36.76 1.04.76 2.1v3.1c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
      ),
      linkedin: (
        <>
          <circle cx="5.1" cy="5.2" r="2" />
          <path d="M3.3 8.4h3.6v12H3.3zM9.1 8.4h3.4V10h.05c.48-.91 1.64-1.87 3.38-1.87 3.61 0 4.28 2.37 4.28 5.45v6.82h-3.61v-6.05c0-1.45-.03-3.32-2.03-3.32-2.04 0-2.35 1.59-2.35 3.21v6.16H9.1z" />
        </>
      ),
      youtube: (
        <>
          <rect
            x="2.2"
            y="5"
            width="19.6"
            height="14"
            rx="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path d="m10 9 5.5 3-5.5 3z" />
        </>
      ),
      telegram: (
        <path d="m2.7 11.4 17.6-7.1c.9-.35 1.7.22 1.4 1.5l-3 14.1c-.22 1-.83 1.25-1.68.78l-4.65-3.43-2.24 2.16c-.25.25-.46.46-.94.46l.33-4.73 8.61-7.78c.37-.33-.08-.52-.57-.19L6.92 12.9l-4.58-1.43c-.99-.31-1-1 .36-1.54Z" />
      ),
      instagram: (
        <>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="17.6" cy="6.5" r="1" />
        </>
      ),
      x: (
        <path d="M18.9 2H22l-6.8 7.8L23 22h-6.1l-4.8-7.1L5.9 22H2.8l7.3-8.4L2.3 2h6.3l4.3 6.5L18.9 2Zm-1.1 18h1.7L7.5 3.9H5.7L17.8 20Z" />
      ),
      facebook: (
        <path d="M13.6 22v-8.8h3l.45-3.45H13.6V7.55c0-1 .28-1.68 1.73-1.68h1.85V2.78A24 24 0 0 0 14.5 2.6c-2.66 0-4.48 1.62-4.48 4.6v2.55H7v3.45h3.02V22h3.58Z" />
      ),
      whatsapp: (
        <>
          <path
            d="M20.4 11.7a8.3 8.3 0 0 1-12.3 7.2L3 20l1.15-4.9a8.3 8.3 0 1 1 16.25-3.4Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.3 7.7c.2-.45.45-.46.75-.46h.55c.18 0 .4.03.53.4l.75 1.8c.1.24.08.43-.08.63l-.53.65c-.16.19-.23.34-.08.6a7.5 7.5 0 0 0 2.1 2.1c.25.15.4.08.6-.08l.65-.53c.2-.16.39-.18.63-.08l1.8.75c.37.15.4.35.4.53v.55c0 .3-.01.55-.46.75-.45.2-1.6.45-3.6-.53a11.3 11.3 0 0 1-3.99-3.99c-.98-2-.73-3.15-.53-3.6Z"
            fill="currentColor"
          />
        </>
      ),
      discord: (
        <>
          <path d="M19.7 5.5a18 18 0 0 0-4.4-1.4l-.55 1.13a16 16 0 0 0-5.5 0L8.7 4.1a18 18 0 0 0-4.4 1.4C1.5 9.6.75 13.6 1.12 17.55a18 18 0 0 0 5.4 2.73l1.17-1.9a12 12 0 0 1-1.84-.9l.45-.35c3.55 1.63 7.4 1.63 10.9 0l.46.35a12 12 0 0 1-1.84.9l1.17 1.9a18 18 0 0 0 5.4-2.73c.44-4.58-.75-8.54-3.09-12.05Z" />
          <ellipse
            cx="9"
            cy="12.1"
            rx="1.4"
            ry="1.8"
            fill="currentColor"
            stroke="none"
          />
          <ellipse
            cx="15"
            cy="12.1"
            rx="1.4"
            ry="1.8"
            fill="currentColor"
            stroke="none"
          />
        </>
      ),
    } satisfies Record<string, ReactNode>
  )[icon] ?? (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  );

  return (
    <svg
      className={`${className} fill-current`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {shape}
    </svg>
  );
}

