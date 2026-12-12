# VitalsGo test strategy

## Required layers

- **Unit:** validation, state transitions, permission checks and domain rules.
- **API integration:** request/response contracts, ownership checks, booking
  conflicts, consent enforcement and safe error responses.
- **UI/component:** navigation, accessible controls, form validation and
  loading/empty/error/success states.
- **Journey:** welcome/search through appointment confirmation, then My Journey.
- **Responsive/accessibility:** narrow mobile, tablet and desktop layouts;
  keyboard operation, focus visibility, labels and adequate contrast.

## Priority scenarios

1. Search with no results, invalid filters, and a successful hospital result.
2. A slot becoming unavailable between display and booking; the API rejects the
   booking without creating a duplicate.
3. Appointment confirmation displays a real response reference or clearly
   labels a local demo, and never implies an external notification was sent.
4. A patient cannot read another patient's medical-document metadata or obtain
   a transfer URL without authorization.
5. Provider access is limited to the provider's affiliation and explicit
   patient consent. Revocation prevents future access.
6. Accommodation inventory conflicts and invalid stay dates are rejected.
7. UI forms present recoverable errors and do not discard entered data.

Use only synthetic fixtures. Do not use real patient records or production
credentials. Passing tests does not establish production readiness or regulatory
compliance.
