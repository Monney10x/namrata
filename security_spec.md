# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false`).
2. **PII Isolation**: All student records (`members`, `payments`, `attendance`, `trash`, `former`) contain PII (names, phone numbers, addresses, ID numbers) and are readable/writable strictly by verified administrators (`isAdmin()`).
3. **Public Surface**: Only `/library_public/info` (containing the library's public phone number and street address) is readable via single-document `get` without authentication; `list` on `/library_public` is denied.
4. **Master Gate & Subcollections**: Subcollections under `/library_admin/{deskId}` require the parent `/library_admin/{deskId}` document to exist (using `exists()` or `existsAfter()` for atomic batch creation) and `isAdmin()`.
5. **Anti-Update-Gap & Shadow Field Guard**: Every `create` and `update` calls a standalone `isValid[Entity](incoming())` helper enforcing `keys().hasAll(...)`, `keys().hasOnly(...)`, data types, strict `.size()` limits, regex checks, and server-side timestamps (`request.time`).
6. **Privilege Escalation Prevention**: Non-admin users cannot create or modify `/admins/{adminUid}` or pass `role: 'admin'`. Admin email checks strictly enforce `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Member Read**: `GET /library_admin/desk/members/1` with `auth = null`.
2. **Non-Admin Authenticated Member List**: `LIST /library_admin/desk/members` with `auth = { uid: 'user1', token: { email: 'attacker@example.com', email_verified: true } }`.
3. **Email Spoofing (Unverified Email)**: `GET /library_admin/desk` with `auth = { uid: 'spoof', token: { email: 'monney10x@gmail.com', email_verified: false } }`.
4. **Self-Assigned Admin Role**: `CREATE /admins/user1` with `{ email: 'user1@example.com', role: 'admin', createdAt: request.time }` by non-admin `user1`.
5. **Shadow / Ghost Field Injection on Member**: `CREATE /library_admin/desk/members/1` by admin including extra key `isSuperAdmin: true`.
6. **Public Info Hijack by Non-Admin**: `UPDATE /library_public/info` by verified non-admin user changing `phone`.
7. **Public Collection Scraping**: `LIST /library_public` without auth.
8. **ID Poisoning**: `CREATE /library_admin/desk/members/<200-char-invalid-id!@#>` violating `isValidId()`.
9. **Client Timestamp Forgery**: `CREATE /library_admin/desk/payments/1` by admin with `createdAt` set to a past timestamp (`!= request.time`).
10. **Immutable Field Mutation**: `UPDATE /library_admin/desk/payments/1` by admin attempting to change `createdAt` or `id`.
11. **Oversized Array / Denial of Wallet**: `CREATE /library_admin/desk/members/1` by admin with `holds` array length `> 4` or `name` length `> 120`.
12. **Orphan Subcollection Write**: `CREATE /library_admin/nonexistent_desk/members/1` when parent `/library_admin/nonexistent_desk` does not exist.
