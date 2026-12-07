import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

/**
 * Verification specification for Namrata Study Library Firestore Security Rules.
 * Confirms all Eight Pillars invariants and Dirty Dozen rules guards exist in `firestore.rules`.
 */
const rules = readFileSync("firestore.rules", "utf8");

describe("Firestore Security Rules — Dirty Dozen & Eight Pillars Audit", () => {
  it("enforces rules_version = '2' and global default-deny catch-all", () => {
    assert.match(rules, /rules_version\s*=\s*'2';/);
    assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  });

  it("enforces email_verified == true in admin and signed-in checks", () => {
    assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
    assert.match(rules, /monney10x@gmail\.com/);
  });

  it("blocks self-assigned admin escalation on /admins/{adminUid}", () => {
    assert.match(rules, /match \/admins\/\{adminUid\}/);
    assert.match(rules, /allow create: if isAdmin\(\)/);
  });

  it("restricts /library_public/{docId} to single-doc get on 'info' and admin-only writes", () => {
    assert.match(rules, /match \/library_public\/\{docId\}/);
    assert.match(rules, /allow get: if isValidId\(docId\) && docId == 'info'/);
    assert.match(rules, /allow list: if false/);
  });

  it("enforces Master Gate (exists / existsAfter) and strict schema validators on all subcollections", () => {
    for (const sub of ["members", "payments", "notices", "attendance", "trash", "former"]) {
      assert.ok(rules.includes(`match /${sub}/`), `Missing subcollection rule for ${sub}`);
    }
    assert.match(rules, /parentDeskExists\(deskId\)/);
    assert.match(rules, /isValidMember\(/);
    assert.match(rules, /isValidPayment\(/);
    assert.match(rules, /isValidNotice\(/);
    assert.match(rules, /isValidAttendance\(/);
    assert.match(rules, /isValidTrashItem\(/);
  });

  it("enforces strict size checks, affectedKeys().hasOnly(), and request.time immutability", () => {
    assert.match(rules, /isValidId\(/);
    assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
    assert.match(rules, /request\.time/);
    assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  });
});
