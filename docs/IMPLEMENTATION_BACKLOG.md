# Implementation backlog

Prioritized work identified in the application review. The booking-integrity
and service-coverage items should be completed before accepting real customer
bookings.

## P0 — Booking integrity

- [ ] **Restrict legacy booking RPCs.** Revoke direct authenticated access to
      legacy booking functions or route them through the canonical validated
      wrapper. Ensure party-size duration and menu rules cannot be bypassed; add a
      database regression test.
- [ ] **Correct one-time availability conflicts.** Compare exact service dates
      when checking conflicts between one-time bookings; retain weekday-overlap
      logic for recurring bookings. Test same-weekday, different-date availability
      and real conflicts.

## P1 — Core product and launch readiness

- [ ] **Manage named service areas.** Build protected admin management for
      confirmed areas, cities, states, postal codes, and active status. Support
      recognizable area labels rather than relying only on raw PIN codes.
- [ ] **Enforce confirmed service coverage.** Validate cook applications and
      customer addresses against active service areas, then recheck area
      eligibility during cook matching and booking creation. Add database and
      validation tests. **Depends on managing named service areas.**
- [ ] **Define remaining booking and pricing policies.** Decide booking
      confirmation, customer-visible prices and fees, and recurring booking start
      and end dates. Cancellation is defined as retaining a cancelled record;
      changes close two hours before the next visit, and recurring changes apply
      to the whole series.
- [ ] **Complete booking lifecycle controls.** Customer cancellation and
      rescheduling are implemented with the agreed two-hour cutoff and recurring
      series behavior. Add payment or explicit quote/price confirmation as decided,
      and keep customer, cook, and admin booking states consistent.
      **Depends on defining the remaining booking and pricing policies.**
- [ ] **Build admin customer and booking tools.** Replace placeholder Customers
      and Bookings sections with protected lookup and support workflows, including
      actions permitted by the finalized booking policy. **Depends on implementing
      booking lifecycle controls.**
- [ ] **Prepare production authentication and recovery.** Configure production
      email delivery and redirect URLs, preserve verified-email approval, add
      password recovery, document admin provisioning, and rotate local development
      credentials before production.
- [ ] **Correct customer-facing guidance.** Replace the Contact page self-link
      with a real contact channel, correct stale signup copy, and align pricing and
      service-area messaging with the live product.
- [ ] **Establish privacy and data controls.** Publish privacy and terms
      information, define retention and account deletion/export support, and
      complete an India-focused privacy and legal review before public launch.
- [ ] **Expand CI regression coverage.** Run database tests in CI and add
      end-to-end coverage for signup, cook application and approval, booking
      assignment, cook schedule access, authorization boundaries, and booking
      invariants. **Depends on the booking-integrity, service-coverage, and
      lifecycle work.**

## P2 — Operational readiness

- [ ] **Add booking and application notifications.** Notify cooks and customers
      about booking confirmation, changes, and cancellation, and notify applicants
      about admin decisions. Include delivery failure handling and retries.
      **Depends on production email setup and booking lifecycle controls.**
- [ ] **Complete admin finance and reporting.** Replace placeholder Payments,
      Subscriptions, and Reports sections with real workflows after the pricing and
      payment data model is agreed. **Depends on booking and pricing policies and
      lifecycle controls.**
- [ ] **Harden production operations.** Add dependency-aware readiness checks,
      structured error reporting, per-user geocoding limits, deployment and
      migration runbooks, and tested backup/restore procedures.
