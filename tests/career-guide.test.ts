import assert from "node:assert/strict";
import test from "node:test";
import { careerPrep } from "../src/data/career-prep";
import { publishedRoles, loadSources } from "../src/lib/content";
import { recruitmentLabel } from "../src/lib/evidence";

test("published roles have their own career preparation examples", () => {
  const roles = publishedRoles();
  const portfolios = new Set<string>();
  for (const { slug } of roles) {
    const prep = careerPrep[slug];
    assert.ok(prep, slug);
    for (const value of Object.values(prep)) assert.ok(value.trim(), slug);
    assert.ok(!portfolios.has(prep.portfolio), slug);
    portfolios.add(prep.portfolio);
  }
});

test("a dated application period expires after its stated last day", () => {
  const audit = { access: "available", recruitment: "accepting", date: "2026-12-14", deadline: "2026-12-20" } as const;
  assert.match(recruitmentLabel(audit, "2026-12-20")!, /12-14 기준 접수 중/);
  assert.match(recruitmentLabel(audit, "2026-12-21")!, /기한 경과/);
  assert.doesNotMatch(recruitmentLabel({ ...audit, recruitment: "apply-link" }, "2026-12-14")!, /접수 중/);
});

test("a stated Korean closing time is respected, including midnight at the start of the day", () => {
  const audit = { access: "available", recruitment: "accepting", date: "2026-12-14", deadline: "2026-12-22", deadlineTime: "18:00" } as const;
  assert.match(recruitmentLabel(audit, "2026-12-22", "17:59")!, /18:00.*마감 예정/);
  assert.match(recruitmentLabel(audit, "2026-12-22", "18:00")!, /기한 경과/);
  assert.match(recruitmentLabel({ ...audit, deadlineTime: "00:00" }, "2026-12-22", "00:00")!, /기한 경과/);
});

test("all hiring references distinguish recruitment from access status", () => {
  for (const source of loadSources()) {
    if (!/job-posting|recruit|selection-notice/.test(source.kind)) continue;
    assert.ok(source.audit?.recruitment, source.id);
    assert.ok(source.audit.date >= source.checkedAt, source.id);
  }
});
