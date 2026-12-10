/**
 * Firestore Security Rules — Dirty Dozen Verification Specification
 * Covers all 12 adversarial payloads defined in security_spec.md.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated SiteConfig UPI Hijack',
    collection: 'site_config/main',
    operation: 'update',
    auth: null,
    payload: { upiId: 'attacker@upi' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Lead Create',
    collection: 'leads/lead-shadow-1',
    operation: 'create',
    auth: null,
    payload: { fullName: 'Eve', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Pre-Approved Review Spoofing',
    collection: 'reviews/rev-spoof-1',
    operation: 'create',
    auth: null,
    payload: { clientName: 'Spammer', rating: 5, message: 'Fake review', approved: true, verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Pre-Verified Lead Payment Spoofing',
    collection: 'leads/lead-spoof-1',
    operation: 'create',
    auth: null,
    payload: { fullName: 'Bob', paymentStatus: 'verified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'PII Leak via Unauthenticated Lead List',
    collection: 'leads',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unfiltered Review Scraping',
    collection: 'reviews',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unverified Email Admin Spoofing',
    collection: 'leads',
    operation: 'list',
    auth: { uid: 'spoof-uid', email: 'mandeepkumar63558@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Self-Assigned Admin Escalation',
    collection: 'admins/user-123',
    operation: 'create',
    auth: { uid: 'user-123', email: 'regular@example.com', email_verified: true },
    payload: { email: 'regular@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Document ID Poisoning (>128 chars)',
    collection: `leads/${'a'.repeat(180)}`,
    operation: 'create',
    auth: null,
    payload: { fullName: 'Attacker' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery on Review',
    collection: 'reviews/rev-time-1',
    operation: 'create',
    auth: null,
    payload: { clientName: 'Test', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Resource Exhaustion Oversized Description',
    collection: 'leads/lead-huge-1',
    operation: 'create',
    auth: null,
    payload: { description: 'x'.repeat(50000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable createdAt Field Tampering',
    collection: 'leads/lead-1',
    operation: 'update',
    auth: { uid: 'admin-uid', email: 'mandeepkumar63558@gmail.com', email_verified: true },
    payload: { createdAt: '2022-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
