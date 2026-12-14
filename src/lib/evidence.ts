import type { Source } from "./content";

export function recruitmentLabel(audit: NonNullable<Source["audit"]>, today: string, time?: string) {
  switch (audit.recruitment) {
    case "accepting": {
      if (!audit.deadline) return "모집 여부 미확인";
      const closing = audit.deadlineTime ? `${audit.deadline} ${audit.deadlineTime} (한국 시간)` : audit.deadline;
      if (audit.deadline < today ||
        (audit.deadline === today && audit.deadlineTime && time && time >= audit.deadlineTime)) {
        return `지난 공고 · ${closing} 기한 경과`;
      }
      return `${audit.date} 기준 접수 중 · ${closing} 마감 예정`;
    }
    case "apply-link": return "지원 링크 확인 · 마감일 미확인";
    case "past": return "지난 공고 사례";
    case "unknown": return "모집 여부 미확인";
    default: return null;
  }
}

export function accessLabel(audit: NonNullable<Source["audit"]>) {
  if (audit.access === "unavailable") return "원문 접근 불가";
  if (audit.access === "limited") return "원문 확인 제한";
  if (audit.access === "changed") return "원문 변경";
  return null;
}
