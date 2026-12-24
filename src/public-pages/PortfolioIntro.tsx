import { useLayoutEffect, useRef } from "react";

const SITE_OWNER_NAME = "Tekeste Birhanu";

export type PortfolioIntroStage = "active" | "exiting" | "done";

export function PortfolioIntro({
  stage,
}: {
  stage: PortfolioIntroStage;
}) {
  const exiting = stage === "exiting";
  const nameRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!exiting || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return undefined;
    const name = nameRef.current;
    const heroName = document.getElementById("home-title");
    if (!name || !heroName) return undefined;

    const start = name.getBoundingClientRect();
    const heroText = document.createRange();
    heroText.selectNodeContents(heroName);
    const endText = heroText.getBoundingClientRect();
    const endTitle = heroName.getBoundingClientRect();
    const dx = endText.left - start.left;
    const dy = endTitle.top - start.top;
    const scaleX = endText.width / start.width;
    const scaleY = endTitle.height / start.height;
    const animation = name.animate(
      [
        {
          transform: "translate3d(0, 0, 0) scale(1, 1)",
          transformOrigin: "top left",
        },
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scaleX}, ${scaleY})`,
          transformOrigin: "top left",
        },
      ],
      {
        duration: 520,
        easing: "linear",
        fill: "forwards",
      },
    );
    return () => animation.cancel();
  }, [exiting]);

  return (
    <div
      className={`site-intro${exiting ? " site-intro--exiting" : ""}`}
      role="status"
      aria-label="Portfolio loading"
      aria-hidden={exiting}
    >
      <div className="site-intro__content">
        <h1
          className="site-intro__name"
          aria-label={SITE_OWNER_NAME}
        >
          <span className="site-intro__name-text" ref={nameRef}>
            {SITE_OWNER_NAME}
          </span>
        </h1>
        <p className="site-intro__quote">Building something that actually works.</p>
        <span className="site-intro__line" aria-hidden="true" />
      </div>
    </div>
  );
}
