import type { getProfileEditorData } from "../../lib/profile-admin.ts";

type ProfileData = Awaited<ReturnType<typeof getProfileEditorData>>;
export type ExperienceEntry = ProfileData["experience"][number];
export type SkillCategory = ProfileData["categories"][number];
export type SkillEntry = SkillCategory["skills"][number];

export type EntryKind = "experience";
type EntryFieldName = "organization" | "role" | "date_range" | "description";
export type EntryDraft = Record<EntryFieldName, string>;

type ProfileAction = () => unknown | Promise<unknown>;
export type ProfileActionRunner = (
  action: ProfileAction,
  successMessage: string | ((result: unknown) => string),
) => Promise<boolean>;

export const ENTRY_FIELDS: Record<
  EntryKind,
  {
    name: EntryFieldName;
    label: string;
    required?: boolean;
    multiline?: boolean;
  }[]
> = {
  experience: [
    { name: "organization", label: "Organization", required: true },
    { name: "role", label: "Role", required: true },
    { name: "date_range", label: "Date range" },
    { name: "description", label: "Description", multiline: true },
  ],
};

export const PROFILE_CONTROL_CLASS =
  "w-full min-w-0 min-h-[44px] rounded-[4px] border border-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit]";
export const PROFILE_SKILL_CONTROL_CLASS = PROFILE_CONTROL_CLASS;
export const PROFILE_LABEL_CLASS =
  "grid gap-[0.35rem] font-mono text-[0.9rem]";
