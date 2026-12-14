import { ArrowDown, BriefcaseBusiness, FileText, UsersRound, Signpost } from "lucide-react";
import { careerPrep } from "@/data/career-prep";
import type { Role } from "@/lib/content";

export type GuideRole = Pick<Role, "slug" | "responsibilities" | "keyDeliverables">;

export function RoleOverview({ role }: { role: GuideRole }) {
  const prep = careerPrep[role.slug];
  const rows = [
    { label: "주요 책임", value: role.responsibilities.join(", "), Icon: BriefcaseBusiness },
    { label: "대표 산출물", value: role.keyDeliverables.join(", "), Icon: FileText },
    { label: "협업 상대", value: prep.partners, Icon: UsersRound },
    { label: "진입 경로 예시", value: prep.entry, Icon: Signpost },
  ];
  return <section className="role-overview" aria-labelledby="role-overview-title">
    <div className="role-overview-heading">
      <h2 id="role-overview-title">직무 한눈에 보기</h2>
      <a href="#application-guide">지원 준비 예시 <ArrowDown size={15} aria-hidden="true" /></a>
    </div>
    <dl>{rows.map(({ label, value, Icon }) =>
      <div key={label}>
        <dt><Icon size={16} aria-hidden="true" />{label}</dt>
        <dd>{value}</dd>
      </div>)}</dl>
  </section>;
}

export function ApplicationGuide({ slug }: { slug: string }) {
  const prep = careerPrep[slug];
  return <section className="application-guide" id="application-guide" aria-labelledby="application-heading">
    <h2 id="application-heading">지원 준비 예시</h2>
    <p>위키에서 만든 연습 예시입니다. 지원 자격과 제출 서류는 <a href="#references">공고 원문</a>에서 확인하세요.</p>
    <dl>
      <div><dt>공고에서 확인할 점</dt><dd>{prep.posting}</dd></div>
      <div><dt>포트폴리오 예시</dt><dd>{prep.portfolio}</dd></div>
      <div><dt>면접 연습 질문</dt><dd>{prep.interview}</dd></div>
    </dl>
  </section>;
}
