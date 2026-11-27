import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { PublicAboutData } from "../../types/content.ts";
import { Reveal } from "../home/Reveal.tsx";

function Skills({
  categories,
}: {
  categories: PublicAboutData["skillCategories"];
}) {
  const populatedCategories = categories.filter(
    (category) => category.skills.length > 0,
  );
  if (populatedCategories.length === 0) return null;
  const columns = Math.min(populatedCategories.length, 6);
  const columnGap = Math.max(6, 24 - (columns - 1) * 3);
  return (
    <div
      className="mt-0 grid grid-cols-2 gap-y-6 [column-gap:var(--skills-column-gap)] min-[1024px]:[grid-template-columns:repeat(var(--skills-columns),minmax(0,1fr))]"
      style={
        {
          "--skills-columns": columns,
          "--skills-column-gap": `${columnGap}px`,
        } as CSSProperties
      }
    >
      {populatedCategories.map((category, index) => (
        <Reveal
          as="div"
          delay={index * 100}
          className="min-w-0"
          key={category.id}
        >
          <h4 className="m-0 font-mono font-bold text-accent-hover [overflow-wrap:anywhere]">
            {category.name}
          </h4>
          <ul className="mt-2 mb-0 grid list-disc gap-1 pl-5 font-normal text-muted [overflow-wrap:anywhere]">
            {category.skills.map((skill) => (
              <li key={skill.id}>{skill.name}</li>
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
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
  const fallbackPhotoUrl = "/profile-placeholder.jpg";
  const [portraitUrl, setPortraitUrl] = useState(
    profile.photoUrl || fallbackPhotoUrl,
  );
  const [portraitVisible, setPortraitVisible] = useState(true);
  useEffect(() => {
    setPortraitUrl(profile.photoUrl || fallbackPhotoUrl);
    setPortraitVisible(true);
  }, [profile.photoUrl]);
  const hasPortrait = portraitVisible && Boolean(portraitUrl);
  const hasSkills = categories.some((category) => category.skills.length > 0);
  const hasExperience = experience.length > 0;
  return (
    <div className="about-content grid gap-8 leading-relaxed">
      <div
        className={`grid grid-cols-1 items-center gap-8${hasPortrait ? " min-[640px]:grid-cols-[minmax(0,1fr)_minmax(10rem,15rem)] min-[1024px]:gap-12" : ""}`}
      >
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
        {hasPortrait && (
          <Reveal
            as="div"
            className="m-0 w-full max-w-[15rem] justify-self-center min-[640px]:justify-self-end"
          >
            <img
              className="aspect-square w-full rounded-full border-4 border-accent object-cover outline outline-1 outline-border outline-offset-4"
              src={portraitUrl}
              alt="Portrait of Tekeste Birhanu"
              onError={() => {
                if (portraitUrl !== fallbackPhotoUrl)
                  setPortraitUrl(fallbackPhotoUrl);
                else setPortraitVisible(false);
              }}
            />
          </Reveal>
        )}
      </div>
      {hasSkills && (
        <section className="grid gap-5" aria-labelledby="skills-title">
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
      {hasExperience && (
        <section
          className="grid gap-5 border-t border-border pt-6"
          aria-labelledby="experience-title"
        >
          <Reveal
            as="h3"
            className="m-0 font-mono text-[1.3rem] font-semibold leading-[1.25] text-accent"
            id="experience-title"
          >
            Experience
          </Reveal>
          <div className="relative ms-[0.4rem] grid gap-6 border-s border-border ps-6">
            {experience.map((entry, index) => (
              <Reveal
                as="article"
                delay={index * 100}
                className="relative min-w-0 before:absolute before:-start-[1.95rem] before:top-[0.25rem] before:size-3 before:rounded-full before:border-2 before:border-accent before:bg-bg before:content-['']"
                key={entry.id}
              >
                <h4 className="m-0 font-mono font-semibold leading-[1.3] text-text">
                  {entry.role}
                </h4>
                <p className="mt-1 mb-0 text-muted">{entry.organization}</p>
                {entry.date_range && (
                  <p className="mt-1 mb-0 font-mono text-base leading-[1.4] text-muted">
                    {entry.date_range}
                  </p>
                )}
                {entry.description && (
                  <p className="mt-2 mb-0 max-w-[70ch] line-clamp-3 whitespace-pre-wrap text-muted">
                    {entry.description}
                  </p>
                )}
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
