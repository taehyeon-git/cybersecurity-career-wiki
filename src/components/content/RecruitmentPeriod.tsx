"use client";

import { useEffect, useState } from "react";
import type { Source } from "@/lib/content";
import { recruitmentLabel } from "@/lib/evidence";

// The static export records the observation. Recheck elapsed deadlines in Korea
// when a reader arrives, including when a tab is restored after the deadline.
export function RecruitmentPeriod({ audit }: { audit: NonNullable<Source["audit"]> }) {
  const [date, setDate] = useState(audit.date);
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });
    const update = () => setDate(clock.format(new Date()));
    const frame = requestAnimationFrame(update);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return <b className="source-tag">{recruitmentLabel(audit, date)}</b>;
}
