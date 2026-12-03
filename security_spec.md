# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants & Master Sources of Truth
1. **Admin Authority & Bootstrapped Identity**: Admin access requires Firebase Authentication with `request.auth.token.email_verified == true` AND either the bootstrapped workspace owner (`uanusha017@gmail.com`) or an active document in `/admins/{request.auth.uid}`. Role escalation on `/admins/{uid}` is strictly restricted to `isSuperAdmin()` and self-demotion/self-escalation is forbidden (`uid != request.auth.uid` for non-bootstrapped updates).
2. **PII Isolation**:
   - `/public_appointments/{appointmentId}`, `/public_leads/{leadId}`, and `/growth_leads/{leadId}` allow strictly schema-validated public `create` (with locked initial `status` and server timestamp `request.time`) and **forbid all non-admin `get`, `list`, `update`, and `delete`**.
   - `/records/{recordId}` permits public `get`/`list` **only** when `resource.data.status == 'published'` AND `resource.data.module in ['blog', 'pages', 'services', 'case-studies', 'careers']`. Private CRM/settings modules (`leads`, `appointments`, `settings`, `team`, `integrations`, `automations`, `applicants`) are never publicly readable.
   - `/blog_comments/{commentId}` omits email addresses from the public document entirely and permits `create` only with `status == 'pending'`, `revision == 1`, `requestKey == commentId`, and either `authorId == 'public_visitor'` (unauthenticated public visitors) or `authorId == request.auth.uid` (authenticated users); only approved comments are readable publicly, while admins can moderate and permanently delete.
   - `/usernames/{username}` forbids collection listing (`allow list: if false;`) and updates (`allow update: if false;`), allowing only exact valid-username `get` for login resolution and owner-bound `create`/`delete`.
   - `/user_profiles/{uid}` restricts `get` strictly to `isAdmin() || request.auth.uid == uid` and `list` to `isAdmin()`.
3. **Referential & Subcollection Integrity (Master Gate)**:
   - `/records/{recordId}/revisions/{revisionId}` enforces `exists(/databases/$(database)/documents/records/$(recordId))` and `incoming().recordId == recordId`.
   - `/growth_leads/{leadId}` enforces `exists(/databases/$(database)/documents/growth_submissions/$(incoming().submissionId))` so orphaned growth leads cannot be injected.
4. **Immutable & Server-Validated Timestamps**:
   - `createdAt == request.time` on `create` and `incoming().createdAt == existing().createdAt` on `update`.
   - `updatedAt == request.time` on every write.
5. **Permanent Deletion Until Explicitly Deleted**:
   - Once created, records remain persisted indefinitely across all devices until `isAdmin()` explicitly executes a `delete` (`deleteDoc`). Public users cannot delete workspace records, leads, appointments, or submissions.
   - `/app_meta/blog_seeded` prevents deleted initial articles from ever resurrecting on refresh.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Public Lead (`public_leads`)**: Adding `"isAdmin": true` or `"extraField": "x"` to a public lead submission -> rejected by `hasOnly(...)`.
2. **Status Spoofing on Public Appointment (`public_appointments`)**: Setting `"status": "confirmed"` instead of `"requested"` -> rejected by status lock `incoming().status == 'requested'`.
3. **Spoofed Unverified Email Admin Token**: Signing in with `uanusha017@gmail.com` where `token.email_verified == false` -> rejected by `request.auth.token.email_verified == true`.
4. **Cross-User Comment Identity Spoofing (`blog_comments`)**: Verified user `uid_A` submits a comment with `"authorId": "uid_B"` -> rejected by `incoming().authorId == request.auth.uid`.
5. **Comment Auto-Approval Bypass (`blog_comments`)**: Reader submits `"status": "approved"` directly -> rejected by `incoming().status == 'pending'`.
6. **PII Blanket Read on `/public_leads` or `/public_appointments` or `/growth_leads`**: Signed-in non-admin user queries or `get`s a lead document -> rejected by `isAdmin()`.
7. **Draft / CRM Record Query Bypass on `/records`**: Non-admin lists `/records` where `module == 'leads'` or `status == 'draft'` -> rejected by `allow list` check (`resource.data.status == 'published' && resource.data.module in [...]`).
8. **ID Poisoning Attack**: Writing a document with a 300-character or slash/dot-injected ID (e.g., `../../admins/evil`) -> rejected by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$` and `<= 128`).
9. **Timestamp Backdating**: Submitting `createdAt` in the past or future instead of `serverTimestamp()` -> rejected by `incoming().createdAt == request.time`.
10. **Immutable Field Mutation (`createdAt` / `ownerId`)**: Updating a `/records/{id}` document with a modified `createdAt` or `ownerId` -> rejected by `incoming().createdAt == existing().createdAt && incoming().ownerId == existing().ownerId`.
11. **Orphaned Growth Lead (`growth_leads`)**: Creating a `growth_leads` document pointing to a non-existent `submissionId` -> rejected by `exists(/databases/$(database)/documents/growth_submissions/$(incoming().submissionId))`.
12. **Self-Privilege Escalation (`admins`)**: Non-super-admin user writes `/admins/$(request.auth.uid)` with `"role": "super_admin"` -> rejected by `isSuperAdmin()`.
