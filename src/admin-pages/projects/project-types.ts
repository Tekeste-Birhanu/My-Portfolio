import type { Tables } from "../../types/database.types.ts";
import { PROJECT_FIELDS } from "../../lib/project-admin.ts";

export type Technology = Tables<"technologies">;
export type TechnologyDeleteConfirmation = {
  technology: Technology;
  projectCount: number;
};
export type ProjectField = (typeof PROJECT_FIELDS)[number];
