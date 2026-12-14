import assert from "node:assert/strict";
import test from "node:test";
import { hiringEvidenceHeading, loadSources, publishedFields, publishedRoadmaps, publishedRoles, tableOfContents } from "../src/lib/content";

test("every published article links to a unique heading containing a registered hiring source", () => {
  const sources = loadSources();
  for (const { body, id, sourceIds } of [...publishedRoles(), ...publishedRoadmaps(), ...publishedFields()]) {
    const listed = sources.filter((source) => sourceIds.includes(source.id));
    const evidence = hiringEvidenceHeading(body, sources);
    assert.ok(evidence?.id, id);
    assert.equal(tableOfContents(body).filter((h) => h.id === evidence.id).length, 1, id);
    const section = body.split(/^## /m).find((part) => part.startsWith(evidence.title));
    assert.ok(listed.some(({ audit, url }) => audit?.recruitment && section?.includes(`](${url})`)), id);
  }
});

test("guide references appear next to the text they support", () => {
  const sources = new Map(loadSources().map((source) => [source.id, source]));
  for (const guide of [...publishedFields(), ...publishedRoadmaps()]) {
    for (const id of guide.sourceIds) {
      assert.ok(guide.body.includes(`](${sources.get(id)?.url})`), `${guide.slug}: unused source ${id}`);
    }
  }
});
