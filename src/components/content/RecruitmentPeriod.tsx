"use client";

import { useEffect, useState } from "react";
import type { Source } from "@/lib/content";
import { recruitmentLabel } from "@/lib/evidence";

// The static export records the observation. Recheck elapsed deadlines in Korea
// when a reader arrives, including when a tab is restored after the deadline.
export function RecruitmentPeriod({ audit }: { audit: NonNullable<Source["audit"]> }) {
  const [now, setNow] = useState<{ date: string; time?: string }>({ date: audit.date });
  useEffect(() => {
    const zone = { timeZone: "Asia/Seoul" };
    const day = new Intl.DateTimeFormat("sv-SE", zone);
    const clock = new Intl.DateTimeFormat("en-GB", { ...zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const update = () => {
      const current = new Date();
      setNow({ date: day.format(current), time: clock.format(current) });
    };
    const frame = requestAnimationFrame(update);
    const interval = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return <b className="source-tag">{recruitmentLabel(audit, now.date, now.time)}</b>;
}
