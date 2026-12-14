import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { validateCitationSourceIds, validateCitationUrls, validateGlossaryAnchors, validateGlossaryReferences, validateInternalDocumentLinks, validateReferences, type ReferenceDocument } from "./validation";
import { fieldDomains } from "./site-data";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const categorySchema = z.enum(["management", "development", "product", "operations", "assessment", "response", "investigation", "research", "customer"]);
const baseSchema = z.object({
  id: slug,
  slug,
  titleKo: z.string().min(2),
  titleEn: z.string().min(2),
  aliases: z.array(z.string()).default([]),
  summary: z.string().min(20),
  sourceIds: z.array(slug).min(1),
  reviewedAt: z.iso.date(),
  reviewStatus: z.enum(["reviewed", "needs-review"]).default("needs-review"),
  publicationStatus: z.enum(["draft", "needs-review", "published", "outdated"]),
});
const roleSchema = baseSchema.extend({
  category: categorySchema,
  responsibilities: z.array(z.string()).min(1),
  typicalTasks: z.array(z.string()).min(1),
  keyDeliverables: z.array(z.string()).min(1),
  relatedRoleIds: z.array(slug).default([]),
  roadmapIds: z.array(slug).default([]),
}).strict();
const roadmapSchema = baseSchema.extend({
  roleIds: z.array(slug).default([]),
}).strict();
const fieldSchema = baseSchema.extend({ roleIds: z.array(slug).min(1) }).strict();

export type Role = z.infer<typeof roleSchema> & { body: string; filePath: string };
export type Roadmap = z.infer<typeof roadmapSchema> & { body: string; filePath: string };
export type Field = z.infer<typeof fieldSchema> & { body: string; filePath: string };
const sourceSchema = z.object({
  id: slug, title: z.string().min(2), organization: z.string().min(2), url: z.url(),
  version: z.string().optional(), checkedAt: z.iso.date(), kind: z.string(), notes: z.string().optional(),
  audit: z.object({
    date: z.iso.date(),
    access: z.enum(["available", "limited", "unavailable", "changed"]),
    recruitment: z.enum(["accepting", "apply-link", "past", "unknown"]).optional(),
    deadline: z.iso.date().optional(),
    deadlineTime: z.iso.time({ precision: -1 }).optional(),
    detail: z.string().optional(),
  }).strict().optional(),
}).superRefine(({ audit }, ctx) => {
  if (audit?.deadlineTime && !audit.deadline) {
    ctx.addIssue({ code: "custom", message: "A closing time requires a closing date" });
  }
  if (audit?.recruitment === "accepting" &&
      (audit.access !== "available" || !audit.deadline || audit.deadline < audit.date)) {
    ctx.addIssue({ code: "custom", message: "Open recruitment needs a verified posting and a current closing date" });
  }
});
export type Source = z.infer<typeof sourceSchema>;
export type Collection = "roles" | "roadmaps";

const schemas = { roles: roleSchema, roadmaps: roadmapSchema };

function readMdxFiles(kind: Collection | "fields"): Array<{ data: unknown; body: string; filePath: string }> {
  const directory = path.join(process.cwd(), "src", "content", kind);
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory)
    .filter((name) => name.endsWith(".mdx"))
    .sort()
    .map((name) => {
      const filePath = path.join(directory, name);
      const parsed = matter(fs.readFileSync(filePath, "utf8"));
      return { data: parsed.data, body: parsed.content.trim(), filePath };
    });
}

export function loadCollection(kind: "roles"): Role[];
export function loadCollection(kind: "roadmaps"): Roadmap[];
export function loadCollection(kind: Collection): Array<Role | Roadmap> {
  return readMdxFiles(kind).map(({ data, body, filePath }) => {
    const parsed = schemas[kind].safeParse(data);
    if (!parsed.success) throw new Error(`${filePath}: ${parsed.error.message}`);
    if (parsed.data.publicationStatus === "published" && body.length < 1800) {
      throw new Error(`${filePath}: published career article must contain at least 1800 characters`);
    }
    return { ...parsed.data, body, filePath } as Role | Roadmap;
  });
}

export function publishedRoles() { return loadCollection("roles").filter((item) => item.publicationStatus === "published"); }
export function publishedRoadmaps() { return loadCollection("roadmaps").filter((item) => item.publicationStatus === "published"); }

export function loadFields(): Field[] {
  return readMdxFiles("fields").map(({ data, body, filePath }) => {
    const parsed = fieldSchema.safeParse(data);
    if (!parsed.success) throw new Error(`${filePath}: ${parsed.error.message}`);
    if (parsed.data.publicationStatus === "published" && body.length < 1800) {
      throw new Error(`${filePath}: published field guide must contain at least 1800 characters`);
    }
    return { ...parsed.data, body, filePath };
  });
}

export function publishedFields() { return loadFields().filter((item) => item.publicationStatus === "published"); }

export function loadSources(): Source[] {
  const file = path.join(process.cwd(), "src", "data", "sources.json");
  return z.array(sourceSchema).parse(JSON.parse(fs.readFileSync(file, "utf8")));
}

export function validateContent(): string[] {
  const roles = loadCollection("roles");
  const roadmaps = loadCollection("roadmaps");
  const fields = loadFields();
  const sources = loadSources();
  const sourceIds = new Set(sources.map((source) => source.id));
  const refs: ReferenceDocument[] = [
    ...roles.map((item) => ({ kind: "role" as const, id: item.id, slug: item.slug, publicationStatus: item.publicationStatus, sourceIds: item.sourceIds, relatedRoleIds: item.relatedRoleIds })),
    ...roadmaps.map((item) => ({ kind: "roadmap" as const, id: item.id, slug: item.slug, publicationStatus: item.publicationStatus, sourceIds: item.sourceIds, relatedRoleIds: item.roleIds })),
    ...fields.map((item) => ({ kind: "field" as const, id: item.id, slug: item.slug, publicationStatus: item.publicationStatus, sourceIds: item.sourceIds, relatedRoleIds: item.roleIds })),
  ];
  const errors = validateReferences(refs, sourceIds);
  const knownDomains = new Set<string>(fieldDomains);
  const publishedRoleIds = new Set(roles.filter((role) => role.publicationStatus === "published").map((role) => role.id));
  const publishedRoleSlugs = new Map(roles.filter((role) => role.publicationStatus === "published").map((role) => [role.id, role.slug]));
  for (const domain of fieldDomains) {
    if (fields.filter((field) => field.publicationStatus === "published" && field.id === domain).length !== 1) {
      errors.push(`${domain}: expected one published domain guide`);
    }
  }
  for (const field of fields) {
    if (!knownDomains.has(field.id)) errors.push(`${field.id}: unknown security domain`);
    if (field.id !== field.slug) errors.push(`${field.id}: field id and slug must match`);
    if (field.roleIds.length !== new Set(field.roleIds).size) errors.push(`${field.id}: duplicate roleIds`);
    if (field.publicationStatus === "published") {
      for (const roleId of field.roleIds) if (!publishedRoleIds.has(roleId)) errors.push(`${field.id}: related role ${roleId} is not published`);
      const linkedRoleSlugs = [...field.body.matchAll(/\]\(\/careers\/([a-z0-9-]+)\/\)/g)].map((match) => match[1]);
      const expectedRoleSlugs = new Set(field.roleIds.map((roleId) => publishedRoleSlugs.get(roleId)).filter((value): value is string => !!value));
      if (linkedRoleSlugs.length !== new Set(linkedRoleSlugs).size) errors.push(`${field.id}: duplicate career link in field body`);
      for (const linkedSlug of linkedRoleSlugs) if (!expectedRoleSlugs.has(linkedSlug)) errors.push(`${field.id}: career link ${linkedSlug} is missing from roleIds`);
      for (const expectedSlug of expectedRoleSlugs) if (!linkedRoleSlugs.includes(expectedSlug)) errors.push(`${field.id}: roleIds entry ${expectedSlug} is not linked in body`);
    }
  }
  const roadmapIds = new Set(roadmaps.map((item) => item.id));
  for (const role of roles) for (const roadmapId of role.roadmapIds) if (!roadmapIds.has(roadmapId)) errors.push(`${role.id}: missing roadmap ${roadmapId}`);
  for (const source of sources) if (sources.filter((item) => item.id === source.id).length > 1) errors.push(`duplicate source id: ${source.id}`);
  const terms = z.array(z.object({ term: z.string().min(1), english: z.string().min(1), definition: z.string().min(10), sourceIds: z.array(slug).min(1) }).strict()).parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "content", "glossary", "terms.json"), "utf8")));
  errors.push(...validateGlossaryReferences(terms, sourceIds));
  errors.push(...validateGlossaryAnchors([...roles, ...roadmaps, ...fields], terms));
  errors.push(...validateInternalDocumentLinks(
    [...roles, ...roadmaps, ...fields],
    new Set(roles.filter((role) => role.publicationStatus === "published").map((role) => role.slug)),
    new Set(roadmaps.filter((roadmap) => roadmap.publicationStatus === "published").map((roadmap) => roadmap.slug)),
    new Set(fields.filter((field) => field.publicationStatus === "published").map((field) => field.slug)),
  ));
  errors.push(...validateCitationUrls([...roles, ...roadmaps, ...fields], sources));
  errors.push(...validateCitationSourceIds([...roles, ...roadmaps, ...fields], sources));
  for (const item of [...roles, ...roadmaps, ...fields]) if (/\/(?:knowledge|comparisons|knowledge-map)\//.test(item.body)) errors.push(`${item.id}: removed section link in body`);
  return [...new Set(errors)];
}

export function tableOfContents(body: string): Array<{ id: string; title: string }> {
  return body.split("\n")
    .filter((line) => /^##\s+/.test(line))
    .map((line) => {
      const title = line.replace(/^##\s+/, "").replace(/[*_`]/g, "").trim();
      return { title, id: headingId(title) };
    });
}

export function headingId(text: string): string {
  return text.toLocaleLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");
}

// Follow the posting cited in the article, even when the editor changes the heading.
export function hiringEvidenceHeading(body: string, sources: Source[]) {
  const postings = new Set(sources.filter((source) => source.audit?.recruitment).map((source) => source.url));
  const sections = body.split(/(?=^##\s+)/m).filter((section) =>
    /^##\s+/.test(section) && Array.from(section.matchAll(/\]\((https?:\/\/[^)]+)\)/g))
      .some((match) => postings.has(match[1])),
  );
  const headings = sections.map((section) => tableOfContents(section)[0]);
  return headings.find(({ title }) => /채용|근거|공고/.test(title)) ?? headings[0];
}
