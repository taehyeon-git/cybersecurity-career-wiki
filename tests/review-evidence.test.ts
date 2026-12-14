import assert from "node:assert/strict";
import test from "node:test";
import { loadSources, publishedRoles, roleEvidenceHeading, tableOfContents } from "../src/lib/content";

test("every published role links to a unique heading containing a registered hiring source", () => {
  const sources = loadSources();
  const roles = publishedRoles();
  assert.ok(roles.length > 0);
  for (const role of roles) {
    const listed = sources.filter((source) => role.sourceIds.includes(source.id));
    const evidence = roleEvidenceHeading(role.body, listed);
    assert.ok(evidence?.id, role.id);
    assert.equal(tableOfContents(role.body).filter((h) => h.id === evidence.id).length, 1, role.id);
    const section = role.body.split(/^## /m).find((part) => part.startsWith(evidence.title));
    assert.ok(listed.some(({ audit, url }) => audit?.recruitment && section?.includes(`](${url})`)), role.id);
  }
});
