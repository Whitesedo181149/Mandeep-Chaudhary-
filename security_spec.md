# Firestore Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Site Configuration (`/site_config/main`)**: Publicly readable by visitors; writable ONLY by a verified Admin (`email_verified == true` and bootstrapped admin email or `/admins/{uid}` entry). All string lengths and bounded arrays are strictly enforced.
2. **Marketplace Products (`/products/{productId}`)**: Public `list` queries MUST filter `enabled == true`; only Admins can read disabled drafts or create/update/delete products.
3. **Client Reviews (`/reviews/{reviewId}`)**: Public `list`/`get` is strictly restricted to `approved == true`. Public visitors can `create` reviews ONLY with `approved == false`, `verified == false`, valid rating (`1..5`), bounded strings, and server timestamp (`createdAt == request.time`). Only Admins can approve, verify, edit, or delete reviews.
4. **Client Project Leads & Advance Payments (`/leads/{leadId}`)**: Strictly PII-isolated (`email`, `whatsapp`, `paymentScreenshotUrl`). Public visitors have ZERO `get` or `list` access. Public visitors may `create` ONLY with `paymentStatus == 'pending'`, `adminNotes == ''`, bounded strings, and `createdAt == request.time`. Only Admins can read, verify/reject payment status, or delete leads.
5. **Admins Registry (`/admins/{adminUid}`)**: Never writable by non-admins; prevents self-assigned privilege escalation.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST fail with PERMISSION_DENIED)
1. **Unauthenticated SiteConfig Hijack**: Anonymous `update` on `/site_config/main` attempting to replace `upiId` with `"attacker@upi"`.
2. **Shadow Field Injection on Lead Create**: Public `create` on `/leads/lead-1` including extra ghost field `isAdmin: true`.
3. **Pre-Approved Review Spoofing**: Public `create` on `/reviews/rev-1` passing `{ clientName: "Spam", rating: 5, message: "Great", approved: true, verified: true }`.
4. **Pre-Verified Payment Spoofing**: Public `create` on `/leads/lead-2` passing `paymentStatus: "verified"` instead of `"pending"`.
5. **PII Leak via Lead Read**: Unauthenticated or non-admin user calling `get` or `list` on `/leads`.
6. **Unfiltered Review Scraping**: Public `list` on `/reviews` without `where('approved', '==', true)` attempting to read unapproved submissions.
7. **Email Spoofing Attack**: Signed-in user with matching admin email string but `email_verified: false` attempting to read `/leads`.
8. **Self-Assigned Admin Escalation**: Non-admin signed-in user calling `create` on `/admins/{ownUid}` with `{ role: "admin" }`.
9. **ID Poisoning Attack**: Public `create` on `/leads/{200-char-junk-id}` exceeding 128 chars or containing invalid characters.
10. **Client Timestamp Forgery**: Public `create` on `/reviews/rev-2` with backdated client `createdAt` instead of `request.time`.
11. **Value Poisoning / Resource Exhaustion**: Public `create` on `/leads/lead-3` with a 50KB `description` string exceeding `maxLength: 3000`.
12. **Immutable Field Tampering**: Attempt to modify `createdAt` during an `update` on `/leads/lead-1`.
