import { useEffect, useRef, useState } from "react";
import type { PublicAboutData } from "../../types/content.ts";
import { Reveal } from "../home/Reveal.tsx";

export function ProfilePortrait({ photoUrl }: { photoUrl: string }) {
  const fallbackPhotoUrl = "/profile-placeholder.jpg";
  const [portraitUrl, setPortraitUrl] = useState(photoUrl || fallbackPhotoUrl);
  const [portraitVisible, setPortraitVisible] = useState(true);
  useEffect(() => {
    setPortraitUrl(photoUrl || fallbackPhotoUrl);
    setPortraitVisible(true);
  }, [photoUrl]);
  if (!portraitVisible || !portraitUrl) return null;
  return (
    <img
      className="aspect-square w-full rounded-full border-4 border-accent object-cover outline outline-1 outline-border outline-offset-4"
      src={portraitUrl}
      alt="Portrait of Tekeste Birhanu"
      onError={() => {
        if (portraitUrl !== fallbackPhotoUrl) setPortraitUrl(fallbackPhotoUrl);
        else setPortraitVisible(false);
      }}
    />
  );
}

function Skills({
  categories,
}: {
  categories: PublicAboutData["skillCategories"];
}) {
  const populatedCategories = categories.filter(
    (category) => category.skills.length > 0,
  );
  if (populatedCategories.length === 0) return null;
  return (
    <div className="mt-0 grid gap-3 min-[640px]:grid-cols-2">
      {populatedCategories.map((category, index) => (
        <Reveal
          as="div"
          delay={index * 100}
          className="grid min-w-0 content-start gap-2 rounded-[4px] border border-border/30 bg-surface/45 p-3"
          key={category.id}
        >
          <h4 className="m-0 font-mono font-bold text-accent-hover [overflow-wrap:anywhere]">
            {category.name}
          </h4>
          <ul className="m-0 flex min-w-0 list-none flex-wrap gap-2 p-0 font-normal [overflow-wrap:anywhere]">
            {category.skills.map((skill) => (
              <li className="rounded-[4px] bg-bg px-2 py-0.5 text-xs text-muted min-[640px]:px-3 min-[640px]:py-1 min-[640px]:text-sm" key={skill.id}>
                {skill.name}
              </li>
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
  );
}

function JourneyEntry({
  entry,
}: {
  entry: PublicAboutData["experience"][number];
}) {
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);

  useEffect(() => {
    const element = descriptionRef.current;
    if (!element || expanded || !entry.description) return;

    const measureOverflow = () => {
      const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
      setCanExpand(element.scrollHeight > lineHeight * 2 + 1);
    };
    measureOverflow();
    const observer = new ResizeObserver(measureOverflow);
    observer.observe(element);
    return () => observer.disconnect();
  }, [entry.description, expanded]);

  const toggle = () => {
    if (canExpand) setExpanded((current) => !current);
  };
  const descriptionId = `journey-description-${entry.id}`;

  return (
    <article
      className={`relative min-w-0 rounded-sm before:absolute before:-start-[1.95rem] before:top-[0.25rem] before:size-3 before:rounded-full before:border-2 before:border-accent before:bg-bg before:content-['']${canExpand ? " cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-border focus-visible:outline-offset-4" : ""}`}
      key={entry.id}
      role={canExpand ? "button" : undefined}
      tabIndex={canExpand ? 0 : undefined}
      aria-expanded={canExpand ? expanded : undefined}
      aria-controls={canExpand ? descriptionId : undefined}
      onClick={(event) => {
        toggle();
        if (event.detail > 0) event.currentTarget.blur();
      }}
      onKeyDown={(event) => {
        if (!canExpand || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        toggle();
      }}
    >
      <h4 className="m-0 font-mono font-semibold leading-[1.3] text-text">
        {entry.role}
      </h4>
      <p className="mt-1 mb-0 text-muted">{entry.organization}</p>
      {entry.date_range && (
        <p className="mt-1 mb-0 inline-flex items-center gap-1.5 font-mono text-sm leading-[1.4] text-accent-hover">
          <svg className="size-4 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2.25" y="3.5" width="11.5" height="10.25" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M5 2.25v2.5M11 2.25v2.5M2.5 6.25h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          {entry.date_range}
        </p>
      )}
      {entry.description && (
        <div className="relative mt-2 max-w-[70ch]">
          <p
            ref={descriptionRef}
            id={descriptionId}
            className={`m-0 text-muted${expanded ? " whitespace-pre-wrap" : ` max-h-[4.875em] overflow-hidden${canExpand ? " [mask-image:linear-gradient(to_bottom,#000_0%,#000_66%,transparent_100%)]" : ""}`}`}
          >
            {entry.description}
          </p>
          {canExpand && !expanded && (
            <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 text-accent/80" aria-hidden="true">
              <svg className="size-4" viewBox="0 0 16 16" fill="none">
                <path d="m3.5 6 4.5 4.5L12.5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
        </div>
      )}
    </article>
  );
}

export function AboutContent({
  profile,
  experience,
  categories,
}: {
  profile: PublicAboutData["profile"];
  experience: PublicAboutData["experience"];
  categories: PublicAboutData["skillCategories"];
}) {
  const hasSkills = categories.some((category) => category.skills.length > 0);
  const hasExperience = experience.length > 0;
  return (
    <div className={`about-content grid gap-8 leading-relaxed${hasExperience && hasSkills ? " min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
      <div className="grid content-start gap-8">
        <Reveal as="div" className="m-0">
          <h2
            id="about-title"
            className="m-0 mb-6 max-w-none font-mono text-[clamp(1.65rem,3vw,2rem)] font-semibold tracking-[-0.035em] text-text"
          >
            About Me
          </h2>
          {profile.intro && (
            <p className="m-0 max-w-[65ch] whitespace-pre-wrap text-lg leading-relaxed text-muted [overflow-wrap:anywhere]">
              {profile.intro}
            </p>
          )}
        </Reveal>
        {hasSkills && (
          <section className="grid content-start gap-5" aria-labelledby="skills-title">
            <Reveal
              as="h3"
              className="m-0 font-mono text-[1.3rem] font-semibold leading-[1.25] text-accent"
              id="skills-title"
            >
              Skills
            </Reveal>
            <Skills categories={categories} />
          </section>
        )}
      </div>
      {hasExperience && (
        <section
          className="grid content-start gap-5"
          aria-labelledby="experience-title"
        >
          <Reveal
            as="h3"
            className="m-0 font-mono text-[1.3rem] font-semibold leading-[1.25] text-accent"
            id="experience-title"
          >
            My Journey
          </Reveal>
          <div className="relative ms-[0.4rem] grid gap-9 border-s border-accent/40 ps-6">
            {experience.map((entry) => (
              <JourneyEntry entry={entry} key={entry.id} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
