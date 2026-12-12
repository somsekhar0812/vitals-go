# VitalsGo product delivery roadmap

**Status:** Working product plan; no external integrations or partner commitments are assumed.
**Product intent:** Help travelers find nearby healthcare, request or book care with honest status, keep their medical documents accessible, and share only what they choose with a care provider.

## 1. Product definition

### Who it serves

- First launch: domestic travelers in one deliberately selected pilot city or region.
- Later: inbound international travelers, including account and support flows that do not require ABHA or Aadhaar.
- Care supply: government facilities, private clinics, and larger hospital groups, added only with a source and a truthful booking method.

### Core promise

At a traveler's chosen location, help them discover relevant care nearby (default search radius may be 5 km), understand whether a listing is verified and current, and either book through an authoritative schedule or clearly submit a request that still needs the facility to respond. Let travelers keep their own documents and present or share selected records with explicit control.

### Explicit boundaries

- A map/directory listing is not a live appointment slot. An unconnected facility can receive a **contact/request for assistance**, not a confirmed booking. The app must not send the traveler’s medical details to an unclaimed facility by default.
- Location permission is optional. A traveler can enter a city/address; distance and results must identify the location used and data source.
- Emergency support is guidance and verified contact actions. The app must not claim to dispatch an ambulance or give emergency priority unless a contracted, operational service confirms it.
- Symptom support starts with clinician-reviewed information and emergency escalation. The app does not diagnose, prescribe, or autonomously assign priority. Any future AI is decision support under qualified clinical governance, with measured performance and human responsibility.
- A Platform Health ID is an opaque account identifier, not proof of identity, a medical credential, or authorization to view records. A QR code must not embed health data or be a long-lived bearer credential.
- Records stay private by default. Access is limited to named recipients, records, purpose, and duration, with revocation and auditable server enforcement.

## 2. Current implementation snapshot

This is a code/runtime snapshot from the latest local audit, not a claim about production. The active app is Expo/React Native (`apps/mobile`); the workspace also contains Next.js traveler and staff portals. The NestJS API uses Prisma and PostgreSQL. The pasted MySQL examples are proposals, not the database configured by this repository. Do not start a MySQL migration without a separately approved architecture decision and migration plan.

| Capability | Current state | Work still required |
|---|---|---|
| Traveler UI | 43 Expo route files, 39 screen folders, five primary destinations; many screen flows and safe unavailable/empty states exist. | Select the canonical traveler client and reconcile duplicate/stale screen status documentation. Verify each critical journey against the running app. |
| API and data layer | NestJS REST API, shared TypeScript contracts/client/validation, Prisma/PostgreSQL, authentication/profile, discovery and appointment modules, and staff API modules exist. | Operationalize a single environment/runbook; add a standard health/readiness route; keep API contracts and screens aligned. |
| Provider discovery | Doctor/hospital/specialty endpoints respond but the local database has no provider records. Current app config reports demo mode. | Contract and connect a source, or load clearly labelled synthetic records for UI-only development. Add source, verification state, and freshness to results. |
| Booking | Appointment request/list/detail/cancel and staff status paths exist. | No provider-backed schedule or authoritative slot confirmation is configured. Add live slot validation, idempotency, provider response reconciliation, and real partner data before describing a booking as confirmed. Reschedule is not a complete server-backed flow. |
| Accommodation | API can return synthetic demo listings. | No verified inventory or live reservation source; keep this out of “confirmed” claims until contracted and integrated. |
| Medical records | UI screens exist and the API config disables medical document storage. Provider portal has consent-scoped metadata handling, but traveler grant creation/revocation and secure document upload/download are not complete. | Private object storage, malware checks, secure authorization and consent lifecycle, audit, retention/deletion, and tests. Do not store records in unsecured local storage. |
| Notifications | UI exists; notification list API is missing. | Server records, delivery status, category preference endpoints, and permission behavior. |
| Symptom/emergency | Informational/placeholder flows exist. No clinical triage engine or emergency dispatch integration is configured. | Clinician-owned content, safety review, verified local contacts and clear limitations. Keep generative AI out of diagnosis/prescribing. |
| Partner onboarding | Provider/property/admin API modules and some authorization/audit paths exist; portal UI workflows are not all wired. | Self-serve claim review, identity/organization verification, staff roles, partner support and vendor onboarding processes. A submitted license number must not automatically mark an organization verified. |
| Release confidence | Type checks, mobile tests and Prisma validation passed in the prior audit; lint passed with a provider-portal hook warning. | Full web export/build, end-to-end tests, real-device/responsive and accessibility audit, security review, production deployment/monitoring. This workspace currently has no Git metadata, so establish reliable version control before substantial delivery. |

**Local-data caveat:** The last database count check found zero hospitals, doctors, slots, appointments, and accommodations in the local VitalsGo database. Do not infer real data merely because an endpoint returns HTTP 200. A separate application on port 3000 from `/Users/omsekhar/vitalsgo-source` uses a different stack and is not evidence that this app has those integrations.

## 3. Architecture and integration decisions

1. **Keep PostgreSQL/Prisma for the current product.** It is already the declared and implemented stack. PostgreSQL supports geographic querying (with PostGIS if needed); MySQL is not a requirement of the product. Compare migration costs only if a documented constraint emerges.
2. **Keep the backend as the integration boundary.** Mobile/web clients call VitalsGo APIs; provider secrets and vendor credentials stay server-side. Add provider adapters behind typed contracts instead of putting vendor logic into screens.
3. **Model supply by source and capability.** Each facility/provider record needs provenance, last-checked time, verification status, supported services, and booking capability. Separate directory discovery from live schedule/booking.
4. **Use three honest fulfillment modes:** `DIRECTORY_ONLY`, `REQUEST_PENDING_PROVIDER`, and `LIVE_PARTNER_BOOKING`. Only the last can become confirmed from an authoritative partner confirmation. A manual concierge request remains pending until a person/provider confirms it.
5. **Build for the actual partner path.** Evaluate ABDM/UHI and direct hospital/HMS integrations in parallel, but do not treat either as universal coverage. HFR is facility registry data, not a guarantee of live schedules. ABDM's public UHI page currently lists private physical appointment booking and current network participants as “Coming Soon”; validate onboarding and actual participant coverage with NHA before scheduling it as a dependency. [ABDM UHI](https://abdm.gov.in/UHI) [ABDM HFR/PHR/HIE-CM guidance](https://abdm.gov.in/strapicms/uploads/HIP_HIU_Guidelines_f85df336ec.pdf)
6. **Do not copy the pasted sample implementation into the production API.** It is an illustrative sketch, not production-safe code. Examples of blocking issues: it marks a hospital verified after format validation only; exposes patient records through a bearer magic link; approves consent without showing/validating detailed scope; creates links and WhatsApp messages before a provider has accepted a booking; sends patient identifiers and clinical notes through WhatsApp; accepts untrusted `userId` bodies; returns server error messages; and has a malformed WhatsApp URL. Its file pipeline sends health documents to an AI provider and writes extracted diagnoses/medications directly into the active summary without user/provider review. These require redesign and security/clinical review, not patching in place.

## 4. Delivery phases and exit criteria

### Phase 0 — Make the plan and repository trustworthy

**Tasks**

- Put the workspace under Git, establish a protected main branch and feature branches, and capture the current working state before edits.
- Declare the canonical traveler product for the next milestone (Expo mobile, Next.js web, or both) and label the other client’s parity status.
- Replace the stale “all planned” or contradictory implementation-status text with one screen/feature ledger: `planned`, `implemented`, `demo`, `integrated`, `verified`.
- Add dev/test/prod environment documentation, secret handling, database reset/seed commands, API health/readiness checks, and a support/incident owner.
- Record partner, legal, clinical, and security dependencies separately from code tasks.

**Exit gate:** A new developer can run the chosen app/API/database from documented commands; every feature’s state can be traced to code, endpoint, data source, and test.

### Phase 1 — Ship a trustworthy local discovery MVP

**Tasks**

- Select a pilot geography and define what “within 5 km” means (straight-line distance for initial ranking versus driving ETA from a map provider). Let users search by typed location when GPS is denied.
- Choose the first legitimate facility data path: direct facility onboarding, licensed directory feed, public registry terms/API, or a contracted aggregator. Do not scrape or bulk import data without checking its license and freshness.
- Build facility/provider ingestion with deduplication, source timestamps, location quality, verification status, specialty/services, contact source, and update/error reporting.
- Show search results as “verified”, “listing source”, “last updated”, or “not verified” only when backed by stored evidence. Do not invent ratings, opening status, distance, or appointment availability.
- Seed synthetic test fixtures separately from real data and visibly label them in the UI.

**Exit gate:** Search returns reproducible, source-attributed results in the pilot region; radius/location filters work; stale, empty, permission-denied, and offline states are tested; synthetic records cannot be mistaken for live facilities.

### Phase 2 — Complete one booking journey with real confirmation semantics

**Tasks**

- Select one pilot hospital/clinic and obtain the required written data/API agreement and operational contact before building a production adapter.
- Define API state machine and contract: availability source/freshness, slot hold/expiry, create request, provider confirmation/decline, cancellation, timeout, retry/reconciliation, and audit event.
- Make slot selection revalidate at submit; use idempotency keys; never retry an uncertain create as a new booking until status reconciliation completes.
- Add a partner portal flow for manually managed availability and appointment requests, with staff authentication, organization scope, notifications, and audit. Label partner-entered schedules and freshness.
- For non-integrated facilities, offer call directions or a **request assistance** flow. Do not name it “booked” and do not transmit health details unless the traveler specifically authorizes the recipient and purpose.
- Add integration tests for two concurrent requests to the same slot, expired slots, duplicate taps, provider timeout, stale webhook, cancellation policy, and unauthorized staff.

**Exit gate:** A real pilot booking can be followed from search to the partner’s authoritative response; pending and confirmed are distinct; duplicate/retry paths do not create duplicate appointments; failed and timed-out results recover safely.

### Phase 3 — Scale supply with partner onboarding and adapters

**Tasks**

- Build self-serve facility claiming with independent verification queues. Verify organization identity, facility control, authorized staff, provider registration where relevant, and official contact channels before enabling booking or record access.
- Keep listing ingestion, claim verification, direct HMS adapters, and network adapters separate. Preserve provenance when an unclaimed listing becomes claimed; do not silently upgrade it to verified.
- Investigate ABDM/UHI sandbox and participant onboarding with NHA; run a small technical spike only after confirming available use cases, sandbox access, certification, and actual pilot participant coverage. Treat HFR as a discovery/registry source, not live schedule supply.
- Evaluate each commercial aggregator/HMS vendor on contract rights, geography, records/consent responsibilities, fees, uptime, test environment, confirmation/cancel semantics, and data processor terms.
- Add a vendor adapter certification checklist and per-partner monitoring, retry, and reconciliation dashboard.

**Exit gate:** Each live source has a signed/approved integration path, sandbox or test evidence, operational owner, documented limitations, and monitoring. No vendor is marketed as integrated based only on an API key or directory listing.

### Phase 4 — Deliver the secure traveler medical locker

**Tasks**

- Threat-model document upload, storage, preview, sharing, QR, offline export, support access, and deletion/retention.
- Add private object storage with encryption/key management, malware/file validation, file-size/type limits, server-issued upload authorization, ownership checks, and short-lived read access after authorization. Keep sensitive payloads out of logs and analytics.
- Implement patient-controlled consent with recipient identity, selected record IDs, purpose, expiry, revocation, and immutable access audit. Enforce it on every server read; a UI state is not authorization.
- Separate self-uploaded records from provider-issued records. Show source, uploader, timestamp, and whether structured fields are unverified. OCR results must be proposed fields for human confirmation, never silently overwrite medication/allergy/diagnosis truth.
- Provide a downloadable user-controlled export as an optional feature. Treat any PDF/QR as a copy that can be forwarded; a QR should resolve only to an expiring, scoped server capability and contain no clinical data.
- For non-partner clinicians, first support “traveler displays/downloads their own selected document.” Do not give an unauthenticated clinic a full-record magic link. A partner scan flow requires verified staff plus explicit, specific patient approval.
- Complete privacy notice, retention/deletion rules, access logs, incident response, account recovery, and support procedure before enabling production records.

**Exit gate:** Security testing proves cross-account access is denied, revoked grants stop access, expired links fail, upload scanning blocks unsafe files, access is audited, and retention/deletion behavior is truthful.

### Phase 5 — Add safe symptom and emergency support

**Tasks**

- Establish a clinical owner (qualified India-registered clinician) and an editorial review/versioning process for symptom and emergency content.
- Release clinician-reviewed educational guidance and red-flag escalation first. On emergency answers, direct users to verified local services/in-person care; make no automated ambulance dispatch claim.
- If evaluating AI, use a vendor/clinical procurement and privacy review first. Define permitted inputs/outputs, no diagnosis/prescription, emergency fallback, language evaluation, bias/performance tests, human review, audit and rollback. Do not send patient records to OpenAI/Gemini or use them in generated email without approved data-processing terms and explicit purpose/notice.
- Keep AI-generated OCR/triage content visibly unverified until a person or clinician confirms it. Never auto-populate a provider booking with an AI urgency score as clinical priority.

**Exit gate:** Clinical safety and privacy sign-off; tested red-flag behavior; no model output can bypass emergency guidance or state a diagnosis/prescription; monitoring and disable switch exist.

### Phase 6 — International traveler and travel services

**Tasks**

- Make email and international phone support possible without requiring ABHA, Aadhaar, or passport number by default. Collect identity documents only when a specific partner/legal purpose requires them.
- Add language, time-zone, address, emergency-contact and trip context progressively; keep optional data clearly optional and user-editable.
- Add accommodation and insurance only after selecting verified inventory/partners and contract/support responsibilities. No synthetic price or room should appear as available inventory.

**Exit gate:** Domestic and international account flows pass usability/privacy testing; data minimization is documented; travel service results and confirmations cite authoritative sources.

### Phase 7 — Production readiness and measured expansion

**Tasks**

- Run API, integration, mobile/web E2E, accessibility, responsive, device, load, security, privacy, backup/restore and failure-recovery checks.
- Complete legal review of current DPDP Act/Rules, ABDM obligations for the exact role(s) the company performs, consumer/health platform obligations, telemedicine scope, partner contracts, retention, grievance handling and cross-border processing. The DPDP Rules 2025 have phased commencement, so map the actual dates and obligations with qualified counsel rather than treating a prototype checklist as compliance. [MeitY DPDP Rules and enforcement timeline](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa)
- Set up production environments, key rotation, least-privilege staff access, monitoring/alerts, disaster recovery, security incident handling, customer support, partner support, and release/rollback procedures.
- Track operational metrics: source coverage/freshness by region, result accuracy, partner response time, request-to-confirm conversion, cancellation/conflict rate, consent grant/revoke success, upload failure/scanning, support incidents and accessibility defects. Define targets after pilot baseline measurement.
- Expand region by region only when coverage and support capacity meet agreed targets.

**Exit gate:** Named owners sign off on product, clinical safety, security/privacy, partner operations, support, and release evidence; all launch claims match tested behavior.

## 5. Work that can start now vs. external dependencies

### Can start in the repo now

1. Establish Git and reconcile architecture/status docs.
2. Choose and document canonical mobile/web scope for the next release.
3. Add provider-data provenance/freshness and booking fulfillment contracts without changing production data.
4. Add synthetic-only pilot fixtures and tests for search/booking states.
5. Build partner portal claim/review UI and server verification workflow against a test fixture, explicitly not production-verified.
6. Add privacy/security threat model and fix API health/readiness, observability redaction, and E2E test harness.
7. Keep unavailable integrations visibly unavailable until each gate passes.

### Requires a business/partner decision before production implementation

- Pilot city/region and initial facility types.
- Which facility/provider partner will supply authoritative availability first, and a named operational contact.
- Budget/contract path for maps, messaging, provider directory and/or booking aggregator.
- Whether the first non-integrated-facility action is a user phone call or a staffed concierge request.
- Whether/when to pursue ABDM sandbox onboarding and which roles (EUA, PHR, HIU/HIP) are intended. These roles have distinct registration, access, consent, security and interoperability obligations; they are not a single “ABHA integration.” Official ABDM guidance describes registration/access keys and consent-controlled responsibilities for PHR/HIU roles. [ABDM role guidance](https://abdm.gov.in/strapicms/uploads/HIP_HIU_Guidelines_f85df336ec.pdf)
- Clinical lead and approved symptom guidance; counsel/privacy lead and security owner before medical data or AI processing goes live.

## 6. Safety and compliance notes for planning

- ABDM UHI and HFR participation are not universal and do not promise that every hospital exposes live bookable schedules. The official UHI landing page’s current status should be rechecked during partner discovery. [ABDM UHI status](https://abdm.gov.in/UHI)
- ABDM PHR/HIU/HIP workflows require role-specific registration and consent controls; records are not made available simply by knowing a Platform ID. [ABDM role guidance](https://abdm.gov.in/strapicms/uploads/HIP_HIU_Guidelines_f85df336ec.pdf)
- The NMC telemedicine guidelines state that technology platforms enabling telemedicine must perform RMP due diligence and identify practitioners; AI/ML platforms are not allowed to counsel or prescribe. Keep any future AI feature within qualified clinical and legal review. [NMC Telemedicine Practice Guidelines](https://application.nmc.org.in/storage/mci_gazette_notifications/Portal/Gazette/Ethics-12.05.2020.pdf)
- The 2025 DPDP Rules include phased commencement. Map obligations to the actual enforcement timeline with qualified counsel before launch; do not call the current app “DPDP compliant” without evidence. [MeitY Rules and timeline](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa)
- WhatsApp, email, SMS, map and AI providers are processors/third parties in the data flow. Use them only after assessing purpose, consent/notice, data minimization, security, retention, vendor terms and opt-in; never place diagnosis, record contents, or a reusable access token in a notification.

## 7. Immediate sequence

1. **Product owner:** approve the MVP boundary and select one pilot region.
2. **Engineering lead:** restore Git, designate canonical traveler client, align status docs, and produce one repeatable local runbook.
3. **Partnership lead:** secure an initial facility/clinic and confirm its data, scheduling, confirmation and support process in writing.
4. **Product + engineering:** implement provenance-backed 5 km discovery, then one end-to-end booking adapter; do not build broad vendor abstractions before the first real integration is understood.
5. **Security/privacy + clinical owners:** review the data-sharing model and symptom scope before enabling any record or AI features.
6. **Engineering + QA:** run the phase acceptance tests, review the app in browser/device, and update the progress ledger with evidence.
7. **Expand only after the pilot works:** add self-serve claims, more partner adapters/regions, record sharing, and optional travel services in that order.

No external partnership, API enrollment, production deployment, or sensitive-data feature is assumed to be approved by this plan.
