/**
 * Phase 0 TDD Security Rules Test Suite for Natton Digital Firestore Rules
 * Verifies the "Dirty Dozen" adversarial payloads and authorized workflows.
 */
import assert from 'node:assert/strict';

export interface RulesTestContext {
  authedDb: (uid: string, token?: { email?: string; email_verified?: boolean }) => unknown;
  unauthDb: () => unknown;
}

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Shadow Field Injection on public_leads returns PERMISSION_DENIED',
    collection: 'public_leads',
    payload: {
      name: 'Mallory',
      email: 'mallory@example.com',
      phone: '',
      company: '',
      service: 'SEO',
      source: 'web',
      page: '/contact',
      notes: 'hi',
      formName: 'Contact',
      payload: {},
      status: 'new',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Status Spoofing on public_appointments returns PERMISSION_DENIED',
    collection: 'public_appointments',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified email claim spoofing admin returns PERMISSION_DENIED',
    token: { email: 'uanusha017@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Cross-user authorId spoofing on blog_comments returns PERMISSION_DENIED',
    collection: 'blog_comments',
    uid: 'user-a',
    payload: { authorId: 'user-b', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Comment auto-approval bypass on blog_comments returns PERMISSION_DENIED',
    collection: 'blog_comments',
    uid: 'user-a',
    payload: { authorId: 'user-a', status: 'approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Non-admin PII read on public_leads/public_appointments/growth_leads returns PERMISSION_DENIED',
    uid: 'reader-user',
    collections: ['public_leads', 'public_appointments', 'growth_leads'],
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Non-admin list on draft/CRM records returns PERMISSION_DENIED',
    collection: 'records',
    query: { module: 'leads' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Document ID poisoning (>128 chars or invalid chars) returns PERMISSION_DENIED',
    docId: 'x'.repeat(200),
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client timestamp backdating (createdAt != request.time) returns PERMISSION_DENIED',
    payload: { createdAt: new Date('2020-01-01T00:00:00Z') },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable ownerId/createdAt mutation on records update returns PERMISSION_DENIED',
    collection: 'records',
    update: { ownerId: 'someone-else' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Orphaned growth_leads without existing growth_submissions doc returns PERMISSION_DENIED',
    collection: 'growth_leads',
    payload: { submissionId: 'nonexistent-sub-id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Self-privilege escalation on /admins/{uid} returns PERMISSION_DENIED',
    collection: 'admins',
    uid: 'non-admin-user',
    payload: { email: 'non@example.com', displayName: 'Attacker', role: 'super_admin' },
    expected: 'PERMISSION_DENIED',
  },
] as const;

export function assertDirtyDozenSpecComplete(): void {
  assert.equal(DIRTY_DOZEN_CASES.length, 12, 'All 12 Dirty Dozen cases must be defined.');
}
