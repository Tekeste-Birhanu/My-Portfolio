import { useLayoutEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

type RevealProps = {
  as?: "div" | "section" | "article" | "h1" | "h2" | "h3";
  className?: string;
  delay?: number;
  id?: string;
  children?: ReactNode;
  style?: CSSProperties;
};

export function Reveal({
  as: Element = "div",
  className = "",
  delay = 0,
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const motionAllowed =
      window.matchMedia?.("(prefers-reduced-motion: no-preference)")?.matches ??
      false;
    if (!element || !motionAllowed) {
      return undefined;
    }

    let observer: IntersectionObserver | undefined;
    let fallbackTimer: number | undefined;
    const reveal = () => {
      element.classList.add("is-revealed");
      element.inert = false;
      observer?.unobserve(element);
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
    };

    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return undefined;
    }

    element.inert = true;
    observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some(
            (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.15,
          )
        ) {
          reveal();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );

    const bounds = element.getBoundingClientRect();
    const visibleBottom = window.innerHeight * 0.9;
    const visibleHeight = Math.max(
      0,
      Math.min(bounds.bottom, visibleBottom) - Math.max(bounds.top, 0),
    );
    const visibleWidth = Math.max(
      0,
      Math.min(bounds.right, window.innerWidth) - Math.max(bounds.left, 0),
    );
    const visibleArea = visibleWidth * visibleHeight;
    const elementArea = bounds.width * bounds.height;
    if (elementArea > 0 && visibleArea / elementArea >= 0.15) {
      reveal();
    } else {
      observer.observe(element);
      fallbackTimer = window.setTimeout(reveal, 1600);
    }

    return () => {
      observer?.disconnect();
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <Element
      {...props}
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      className={`scroll-reveal ${className} motion-safe:[html.js-ready_&]:opacity-0 motion-safe:[html.js-ready_&]:translate-y-[30px] motion-safe:[html.js-ready_&]:blur-[6px] motion-safe:[html.js-ready_&.is-revealed]:opacity-100 motion-safe:[html.js-ready_&.is-revealed]:translate-y-0 motion-safe:[html.js-ready_&.is-revealed]:blur-none motion-safe:[html.js-ready_&.is-revealed]:[transition:opacity_700ms_ease-out_var(--reveal-delay,0ms),transform_700ms_ease-out_var(--reveal-delay,0ms),filter_700ms_ease-out_var(--reveal-delay,0ms)]`.trim()}
      style={
        { "--reveal-delay": `${delay}ms`, ...props.style } as CSSProperties
      }
    />
  );
}
