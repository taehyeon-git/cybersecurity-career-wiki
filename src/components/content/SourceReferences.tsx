import { ExternalLink } from "lucide-react";
import type { Source } from "@/lib/content";
import { accessLabel, recruitmentLabel } from "@/lib/evidence";
import { RecruitmentPeriod } from "./RecruitmentPeriod";

export function SourceReferences({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const items = ids.map((id) => sources.find((source) => source.id === id)).filter((item): item is Source => !!item);
  return <section className="source-section" id="references" aria-labelledby="source-heading">
    <div className="section-eyebrow">EVIDENCE</div>
    <h2 id="source-heading">참고자료</h2>
    <p>본문은 자료를 인용한 당시의 업무와 조건을 설명합니다. 지원 링크가 있어도 접수가 끝날 수 있으니 지원 전 원문을 확인하세요.</p>
    <ol>{items.map(({ id, title, url, organization, version, checkedAt, audit }) => {
      const access = audit && accessLabel(audit);
      const recruitment = audit && recruitmentLabel(audit, audit.date);
      return <li key={id} id={`source-${id}`}>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <strong>{title}</strong><ExternalLink size={15} aria-hidden="true" />
          <span className="sr-only"> (새 탭에서 열림)</span>
        </a>
        <span>{organization}{version && ` · ${version}`}</span>
        {audit && (recruitment || access) && <div className="source-status">
          {audit.deadline ? <RecruitmentPeriod audit={audit} /> :
            recruitment && <b className="source-tag">{recruitment}</b>}
          {access && <b className="source-tag">{access}</b>}
          {!audit.deadline && <time dateTime={audit.date}>{audit.date} 점검</time>}
        </div>}
        {audit?.detail && <span>{audit.detail}</span>}
        {(!audit?.recruitment || checkedAt !== audit.date) && !version?.includes(checkedAt) &&
          <span>자료 확인 {checkedAt}</span>}
      </li>;
    })}</ol>
  </section>;
}
