import type { Database, Tables } from "../types/database.types.ts";
import type {
  ContactMethodRow,
  ExperienceRow,
  ProjectMediaRow,
  ProjectRow,
  ProjectSlugRow,
  ProjectTechnologyRow,
  PublicAboutData,
  PublicContactMethod,
  PublicProjectCard,
  PublicProjectDetail,
  SkillCategoryRow,
  SkillRow,
  TechnologyRow,
} from "../types/content.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./supabase.ts";
import { writePublicContentCache } from "./public-content-cache.ts";

const PROJECT_DETAIL_FIELDS = `
  id, name, short_description, key_features, status, repository_url, live_demo_url,
  sort_order, project_slugs(slug, is_current),
  project_technologies(sort_order, technologies(name)),
  project_media(id, storage_path, media_type, alt_text, sort_order, is_main)
`;

const PROJECT_LIST_FIELDS = `
  id, name, short_description, status, repository_url, live_demo_url,
  project_slugs(slug, is_current),
  project_technologies(sort_order, technologies(name)),
  project_media(storage_path, alt_text)
`;

type ProjectSlugLink = Pick<ProjectSlugRow, "slug" | "is_current">;
type TechnologyLink = Pick<ProjectTechnologyRow, "sort_order"> & {
  technologies: Pick<TechnologyRow, "name"> | null;
};
type CardMedia = Pick<ProjectMediaRow, "storage_path" | "alt_text">;
type DetailMedia = Pick<ProjectMediaRow, "id" | "storage_path" | "media_type" | "alt_text" | "sort_order" | "is_main">;
type ProjectCardQueryRow = Pick<ProjectRow, "id" | "name" | "short_description" | "status" | "repository_url" | "live_demo_url"> & {
  project_slugs: ProjectSlugLink[] | null;
  project_technologies: TechnologyLink[] | null;
  project_media: CardMedia[] | null;
};
type ProjectDetailQueryRow = Pick<ProjectRow, "id" | "name" | "short_description" | "key_features" | "status" | "repository_url" | "live_demo_url"> & {
  project_slugs: ProjectSlugLink[] | null;
  project_technologies: TechnologyLink[] | null;
  project_media: DetailMedia[] | null;
};
type ExperienceQueryRow = Pick<ExperienceRow, "id" | "organization" | "role" | "date_range" | "description" | "sort_order">;
type CategoryQueryRow = Pick<SkillCategoryRow, "id" | "name" | "sort_order"> & {
  skills: Pick<SkillRow, "id" | "name" | "sort_order">[] | null;
};
type ContactQueryRow = Pick<ContactMethodRow, "id" | "label" | "method_type" | "icon_key" | "value" | "sort_order">;
type ProjectSlugResult = { project_id: string; projects: ProjectDetailQueryRow | ProjectDetailQueryRow[] | null };

const inFlightRequests = new Map<string, Promise<unknown>>();

function dedupeRequest<T>(key: string, request: () => Promise<T>): Promise<T> {
  const pending = inFlightRequests.get(key);
  if (pending) return pending as Promise<T>;
  const promise = request().finally(() => inFlightRequests.delete(key));
  inFlightRequests.set(key, promise);
  return promise;
}

function client(): SupabaseClient<Database> {
  if (!isSupabaseConfigured || !supabase) {
    const error = new Error("Add the public Supabase URL and anon key to .env or .env.local, then restart the dev server.");
    Object.assign(error, { code: "SUPABASE_NOT_CONFIGURED" });
    throw error;
  }
  return supabase;
}

function unwrap<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw result.error;
  return result.data;
}

function sortByOrder<T extends { sort_order: number }>(items: readonly T[] | null | undefined): T[] {
  return [...(items ?? [])].sort((left, right) => left.sort_order - right.sort_order);
}

function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function publicMedia<T extends Pick<ProjectMediaRow, "storage_path" | "alt_text">>(item: T): T & { url: string } {
  return {
    ...item,
    url: client().storage.from("project-media").getPublicUrl(item.storage_path).data.publicUrl,
  };
}

function mapProjectDetails(row: ProjectDetailQueryRow): PublicProjectDetail {
  const media = sortByOrder(row.project_media);
  const mainMedia = media.find((item) => item.is_main) ?? media[0] ?? null;
  const technologyLinks = sortByOrder(row.project_technologies);
  const currentSlug = row.project_slugs?.find((item) => item.is_current)?.slug;

  return {
    id: row.id,
    name: row.name,
    slug: currentSlug,
    shortDescription: row.short_description,
    keyFeatures: row.key_features,
    status: row.status,
    repositoryUrl: safeHttpUrl(row.repository_url),
    liveDemoUrl: safeHttpUrl(row.live_demo_url),
    technologies: technologyLinks.flatMap((item) => item.technologies ? [item.technologies.name] : []),
    media: media.map(publicMedia),
    image: mainMedia ? publicMedia(mainMedia) : null,
  };
}

function mapProjectCard(row: ProjectCardQueryRow): PublicProjectCard {
  const mainMedia = row.project_media?.[0] ?? null;
  const currentSlug = row.project_slugs?.find((item) => item.is_current)?.slug;
  return {
    id: row.id,
    name: row.name,
    slug: currentSlug,
    shortDescription: row.short_description,
    status: row.status,
    repositoryUrl: safeHttpUrl(row.repository_url),
    liveDemoUrl: safeHttpUrl(row.live_demo_url),
    technologies: sortByOrder(row.project_technologies).flatMap((item) => item.technologies ? [item.technologies.name] : []),
    image: mainMedia ? publicMedia(mainMedia) : null,
  };
}

export async function getPublicProjects(): Promise<PublicProjectCard[]> {
  return dedupeRequest("projects", async () => {
    const db = client();
    let query = db
      .from("projects")
      .select(PROJECT_LIST_FIELDS)
      .order("sort_order", { ascending: true });
    query = query
      .order("is_main", { ascending: false, referencedTable: "project_media" })
      .order("sort_order", { ascending: true, referencedTable: "project_media" })
      .limit(1, { referencedTable: "project_media" });
    const rows = unwrap(await query.returns<ProjectCardQueryRow[]>());
    const projects = (rows ?? []).map(mapProjectCard);
    writePublicContentCache("projects", projects);
    return projects;
  });
}

export async function getPublicAbout(): Promise<PublicAboutData> {
  return dedupeRequest("about", async () => {
    const db = client();
    const [profileResult, experienceResult, categoriesResult] = await Promise.all([
      db.from("profile_content").select("intro, photo_storage_path").eq("id", true).maybeSingle(),
      db.from("experience_entries").select("id, organization, role, date_range, description, sort_order").order("sort_order", { ascending: false }),
      db.from("skill_categories").select("id, name, sort_order, skills(id, name, sort_order)").order("sort_order", { ascending: true }),
    ]);
    const profile = unwrap(profileResult);
    const experience = [...unwrap(experienceResult) as ExperienceQueryRow[]]
      .sort((left, right) => right.sort_order - left.sort_order);
    const categories = unwrap(categoriesResult) as CategoryQueryRow[];
    const about: PublicAboutData = {
      profile: {
        intro: profile?.intro?.trim() ?? "",
        photoUrl: profile?.photo_storage_path
          ? db.storage.from("profile-photo").getPublicUrl(profile.photo_storage_path).data.publicUrl
          : "/profile-placeholder.jpg",
      },
      experience,
      skillCategories: sortByOrder(categories)
        .map((category) => ({
          id: category.id,
          name: category.name,
          sort_order: category.sort_order,
          skills: sortByOrder(category.skills),
        }))
        .filter((category) => category.skills.length > 0),
    };
    writePublicContentCache("about", about);
    return about;
  });
}

function mapContactMethods(rows: readonly ContactQueryRow[] | null): PublicContactMethod[] {
  return sortByOrder(rows).flatMap((method) => {
    if (method.method_type === "email") {
      const address = method.value.trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)
        ? [{ id: method.id, label: method.label, value: address, href: `mailto:${address}`, icon: "email" }]
        : [];
    }
    if (method.icon_key === "phone") {
      const phone = method.value.trim();
      const digitCount = phone.replace(/\D/g, "").length;
      return /^\+?[0-9][0-9 ()-]{5,24}$/.test(phone) && digitCount >= 7 && digitCount <= 15
        ? [{ id: method.id, label: method.label, value: phone, href: `tel:${phone.replace(/[^+\d]/g, "")}`, icon: "phone" }]
        : [];
    }
    const href = safeHttpUrl(method.value);
    return href ? [{ id: method.id, label: method.label, value: method.value.trim(), href, icon: method.icon_key || "website" }] : [];
  });
}

export async function getPublicContact(): Promise<PublicContactMethod[]> {
  return dedupeRequest("contact", async () => {
    const rows = unwrap(await client().from("contact_methods")
      .select("id, label, method_type, icon_key, value, sort_order")
      .order("sort_order", { ascending: true })) as ContactQueryRow[];
    const contact = mapContactMethods(rows);
    writePublicContentCache("contact", contact);
    return contact;
  });
}

export async function getPublicProjectBySlug(slug: string): Promise<PublicProjectDetail | null> {
  const result = unwrap(await client()
    .from("project_slugs")
    .select(`project_id, projects!inner(${PROJECT_DETAIL_FIELDS})`)
    .eq("slug", slug)
    .returns<ProjectSlugResult[]>()
    .maybeSingle());
  const project = Array.isArray(result?.projects) ? result.projects[0] : result?.projects;
  return project ? mapProjectDetails(project) : null;
}
