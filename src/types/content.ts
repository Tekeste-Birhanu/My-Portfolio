import type { Tables } from "./database.types.ts";

export type ProjectRow = Tables<"projects">;
export type ProjectMediaRow = Tables<"project_media">;
export type ProjectSlugRow = Tables<"project_slugs">;
export type ProjectTechnologyRow = Tables<"project_technologies">;
export type TechnologyRow = Tables<"technologies">;
export type ProfileRow = Tables<"profile_content">;
export type ExperienceRow = Tables<"experience_entries">;
export type SkillCategoryRow = Tables<"skill_categories">;
export type SkillRow = Tables<"skills">;
export type ContactMethodRow = Tables<"contact_methods">;

export interface PublicProjectImage extends Pick<ProjectMediaRow, "alt_text" | "storage_path"> {
  url: string;
}

export interface PublicProjectCard {
  id: ProjectRow["id"];
  name: ProjectRow["name"];
  slug: ProjectSlugRow["slug"] | undefined;
  shortDescription: ProjectRow["short_description"];
  status: ProjectRow["status"];
  repositoryUrl: ProjectRow["repository_url"];
  liveDemoUrl: ProjectRow["live_demo_url"];
  technologies: TechnologyRow["name"][];
  image: PublicProjectImage | null;
}

export interface PublicProjectDetail extends PublicProjectCard {
  keyFeatures: ProjectRow["key_features"];
  media: (PublicProjectImage & Pick<ProjectMediaRow, "id" | "media_type" | "sort_order" | "is_main">)[];
}

export interface PublicAboutData {
  profile: { intro: string; photoUrl: string };
  experience: Pick<ExperienceRow, "id" | "organization" | "role" | "date_range" | "description" | "sort_order">[];
  skillCategories: (Pick<SkillCategoryRow, "id" | "name" | "sort_order"> & {
    skills: Pick<SkillRow, "id" | "name" | "sort_order">[];
  })[];
}

export interface PublicContactMethod {
  id: ContactMethodRow["id"];
  label: ContactMethodRow["label"];
  value: string;
  href: string;
  icon: string;
}
