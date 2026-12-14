import fs from "node:fs";
import path from "node:path";
import { publishedFields, publishedRoadmaps, publishedRoles } from "../src/lib/content";
import { textOnlySearchBody, type SearchDocument } from "../src/lib/search";
import terms from "../src/content/glossary/terms.json";
import { careerPrep } from "../src/data/career-prep";

const documents: SearchDocument[] = [
  ...publishedFields().map((item) => ({ id: item.id, type: "field" as const, title: item.titleKo, english: item.titleEn, aliases: item.aliases, summary: item.summary, body: textOnlySearchBody(item.body), href: `/fields/${item.slug}/` })),
  ...publishedRoles().map((item) => ({
    id: item.id, type: "role" as const, title: item.titleKo, english: item.titleEn,
    aliases: item.aliases, summary: item.summary, href: `/careers/${item.slug}/`,
    body: [textOnlySearchBody(item.body), ...item.responsibilities, ...item.keyDeliverables,
      ...Object.values(careerPrep[item.slug])].join(" "),
  })),
  ...publishedRoadmaps().map((item) => ({ id: item.id, type: "roadmap" as const, title: item.titleKo, english: item.titleEn, aliases: item.aliases, summary: item.summary, body: textOnlySearchBody(item.body), href: `/roadmaps/${item.slug}/` })),
  ...terms.map((item, index) => ({ id: `term-${index}`, type: "glossary" as const, title: item.term, english: item.english, aliases: [], summary: item.definition, body: item.definition, href: `/glossary/#${item.english.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "")}` })),
];
const destination = path.join(process.cwd(), "public", "search-index.json");
fs.writeFileSync(destination, JSON.stringify(documents));
console.log(`Search index: ${documents.length} documents`);
