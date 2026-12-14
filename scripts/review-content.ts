import { loadSources, publishedFields, publishedRoadmaps, publishedRoles } from "../src/lib/content";
import terms from "../src/content/glossary/terms.json";

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
const age = (date: string) => (Date.parse(today) - Date.parse(date)) / 86400000;
const docs = [
  ...publishedRoles().map((item) => ({ ...item, href: `/careers/${item.slug}/` })),
  ...publishedFields().map((item) => ({ ...item, href: `/fields/${item.slug}/` })),
  ...publishedRoadmaps().map((item) => ({ ...item, href: `/roadmaps/${item.slug}/` })),
];
const sources = loadSources();
console.log(`검토 목록 (${today}) · 문서 ${docs.length}개 · 출처 ${sources.length}개`);
for (const source of sources) {
  const { audit, checkedAt, id } = source;
  const reasons = [];
  if (!audit || age(audit.date) >= 30) reasons.push("링크 점검");
  if (audit && audit.access !== "available") reasons.push(`접근 상태 ${audit.access}`);
  if (audit?.deadline && audit.deadline < today) reasons.push("모집 기한 경과");
  if (age(checkedAt) >= 90) reasons.push("인용 내용 재검토");
  if (!reasons.length) continue;
  const pages = docs.filter((doc) => doc.sourceIds.includes(id)).map((doc) => doc.href);
  for (const term of terms) if (term.sourceIds.includes(id)) pages.push(`용어집(${term.term})`);
  console.log(`- ${id} · ${reasons.join(", ")} · 자료 확인 ${age(checkedAt)}일 전\n  ${source.url}\n  ${pages.join(", ") || "참조 문서 없음"}`);
}
for (const doc of docs) {
  if (age(doc.reviewedAt) >= 90 || ("reviewStatus" in doc && doc.reviewStatus === "needs-review")) {
    console.log(`- 문서 검토 · ${doc.href} · ${doc.titleKo} · ${age(doc.reviewedAt)}일 전`);
  }
}
