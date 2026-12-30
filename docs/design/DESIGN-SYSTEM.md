# VitalsGo traveler visual system

**Status: implemented in the mobile app, the traveler website and the portals.** The current VitalsGo identity uses
deep navy, teal, warm amber and pale-blue surfaces with readable white cards
and accessible typography. Use the supplied VitalsGo wordmark treatment
consistently; do not add unverified service or integration claims from visual
references.

## Visual principles

- Make the next healthcare-travel action easy to identify, with one prominent
  navy or teal action per view where possible.
- Use pale-blue page surfaces and white cards to keep dense travel and care
  information legible. Use amber as a restrained highlight.
- Reserve gradients for a small number of surfaces, such as the home welcome
  panel and quick-action tiles. Avoid gradient text, full-page gradients,
  glass-heavy effects or decorative shapes that compete with care information.
- Use consistent, simple line icons. Primary mobile navigation pairs icons with
  short labels and retains accessible names and a visible selected state.
- Group related information into rounded, clearly separated cards; use
  whitespace and headings rather than decoration to establish hierarchy.
- Keep provider, appointment, consent, and reservation statuses explicit.
  Never imply a slot, property, price, or booking is confirmed without an
  authoritative response.
- Prefer familiar, plain-language labels and visible text with icons; never
  communicate a status by color alone.

## Color tokens

These values are shared by the mobile app and every website. Websites read them
from `packages/theme/theme.css`; the mobile app keeps the same values in
`apps/mobile/src/theme/colors.ts`. Change both together: the mobile test
`colors.spec.ts` fails if they differ. Do not add new brand colors to a single app.

Keep semantic warning,
error and success colors distinct from brand colors.

| Token | Value | Intended use |
| --- | --- | --- |
| `color.ink` | `#123B5D` | Primary text and headings |
| `color.ink-muted` | `#52616B` | Secondary text |
| `color.action` | `#123B5D` | Primary buttons, links, selected controls |
| `color.secondary` | `#18A999` | Secondary actions and brand emphasis |
| `color.accent` | `#F4C95D` | Small highlights and wordmark period |
| `color.action-soft` | `#E4F0F8` | Pale-blue highlight surfaces |
| `color.page` | `#F3F8FC` | Main page background |
| `color.surface` | `#FFFFFF` | Cards, sheets, fields |
| `color.peach-soft` | `#FFF0E9` | Secondary callouts and warm emphasis |
| `color.peach-ink` | `#713F30` | Peach callout text/icons |
| `color.lavender-soft` | `#EFEFFA` | Secondary progress and wellness cards |
| `color.border` | `#D5E3ED` | Dividers, card outlines, input boundaries |
| `color.success` | `#216E4E` | Success indicator with text/icon |
| `color.warning` | `#875800` | Warning indicator with text/icon |
| `color.danger` | `#9B2C25` | Destructive action and error indicator |
| `color.focus` | `#0B6F68` | Visible keyboard focus ring |

Verify actual text and control contrast for each pair. Do not use accent or
soft-fill colors as text colors. Maintain at least 4.5:1
contrast for normal text and 3:1 for large text and essential UI boundaries;
check actual rendered pairs, including disabled states.

## Typography

Use a system-first sans-serif stack to avoid a runtime font dependency:
`Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
Inter is optional only when it is already licensed and bundled by the
application; system fonts remain the fallback.

| Role | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| Display | `2rem / 1.15` | 650–700 | Welcome or a single page-level hero |
| Page title | `1.5rem / 1.25` | 650–700 | One H1 per route |
| Section title | `1.125rem / 1.35` | 600–650 | Card and content section headings |
| Body | `1rem / 1.5` | 400 | Default content and form labels |
| Supporting | `0.875rem / 1.45` | 400–500 | Metadata, helper text, timestamps |
| Compact label | `0.75rem / 1.4` | 500–600 | Badges and dense metadata only |

Use sentence case, left alignment for long content, and a comfortable measure
(about 65–75 characters). Never make essential instructions or form labels
dependent on the compact label size. Respect browser zoom and user text-size
preferences; allow text to wrap rather than clip.

## Shape, spacing, and elevation

| Token | Value | Intended use |
| --- | --- | --- |
| `radius.control` | `0.875rem` | Inputs, buttons, compact controls |
| `radius.card` | `1.2rem` | Standard cards and list rows |
| `radius.feature` | `1.5rem` | Hero/summary card |
| `radius.pill` | `999px` | Status chips and filter chips |
| `space.1` … `space.8` | `0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3rem` | Consistent 4px-based rhythm |
| `shadow.card` | `0 8px 24px rgb(18 59 93 / 7%)` | Subtle separation for primary cards |
| `shadow.overlay` | `0 12px 32px rgb(18 59 93 / 12%)` | Menus, dialogs, and floating surfaces |

Prefer a subtle border over a shadow for repeated cards. Keep touch targets at
least 44 by 44 CSS pixels, with adequate spacing between adjacent actions.

## Responsive layout

Use mobile-first fluid layouts and shared route content; do not fork the
traveler experience into separate mobile and desktop screen sets.

| Viewport | Layout guidance |
| --- | --- |
| `< 640px` | Single content column, full-width primary actions, compact top bar, bottom navigation for the five primary destinations, filter/detail controls in accessible sheets when useful. |
| `640–1023px` | Center content with a readable max width; use two columns only for related summaries or result/detail content that still reads in order. |
| `≥ 1024px` | Persistent side or top navigation, content max width around `72rem`, optional two-column search/detail layouts, and a narrower readable measure for forms and medical records. |

At all widths preserve DOM reading order, keyboard order, clear page titles,
and access to all five destinations. Avoid horizontal scrolling for ordinary
content. Reserve space for sticky navigation and ensure sticky actions do not
cover the focused field or final form controls.

## Reusable responsive components

Build these as shared patterns with consistent semantics and states:

- **App shell and primary navigation:** destinations are Home, Find Care,
  Bookings, Locker, and Profile. The mobile bottom bar pairs clear line icons
  with short visible labels and marks the current destination programmatically
  and visually.
- **Page header / section heading:** one H1, optional back action and concise
  supporting description; maintain the same hierarchy on detail routes.
- **Primary, secondary, and destructive buttons:** clear text labels, visible
  focus, disabled and pending states. Keep one dominant primary action in a
  decision area; confirm destructive actions before applying them.
- **Search field and filter chips:** persistent labels, clear/reset affordance,
  selected state beyond color, and an announced result count after updates.
- **Provider/property result card:** name, location, verified/demo disclosure,
  relevant services or amenities, and only source-backed price/availability.
  Keep the entire card keyboard-operable without nesting interactive elements.
- **Appointment / reservation summary card:** provider or property, date and
  local time, current status, reference when authoritative, and a clear
  next-action link. Use text plus icon for status.
- **Document row and document detail panel:** metadata only in lists; show
  access/share actions only when authorized and scoped. Never expose a
  document URL or private file contents in a public preview.
- **Consent review panel:** recipient, selected records, purpose, access
  window/scope, and explicit grant/revoke action; make the scope understandable
  before submission.
- **Status badge and inline alert:** pair a concise text label with icon or
  shape; distinguish informational, success, warning, and error without
  relying only on color.
- **Modal / bottom sheet:** use for short secondary decisions or filters;
  trap/restore focus appropriately and provide a visible close/cancel action.
- **Skeleton, empty, and error panels:** preserve the final content structure
  while loading; explain what happened and provide an appropriate retry,
  reset, or next step.

## Required state behavior

Every data-dependent route must specify these states even when an API does not
yet support the feature:

| State | Required behavior |
| --- | --- |
| Loading | Keep page context and navigation visible; use shape-matched skeletons or a labelled progress indicator; avoid announcing every skeleton item. |
| Empty | Explain what is empty, why if known, and the next useful action (search, upload, adjust filters, or return). |
| Error | Use plain language, do not expose private data or raw server errors, preserve safe user input, and offer retry or a safe recovery path. |
| Success | Confirm only after a successful response; show the confirmed status/reference when supplied and explain next steps. |
| Pending / unavailable | Clearly distinguish pending review or unsupported integration from success; never fabricate inventory, confirmation, or a medical-data action. |

## Accessibility and content rules

- Use semantic headings, landmarks, buttons, links, and labelled form controls.
  Associate help/error text with its field and announce validation errors.
- Provide a visible focus indicator of at least 2 CSS pixels and sufficient
  contrast; ensure focus is not obscured by sticky UI.
- Support keyboard operation, screen-reader names, reduced motion, and
  reflow at 200% zoom. Do not convey meaning through color, image, or icon
  alone.
- Use explicit date, time zone, price-source, consent-scope, and booking-status
  labels where applicable. Avoid ambiguous abbreviations in healthcare flows.
- Keep medical details private by default. Ask for explicit, scoped consent
  before sharing; explain that revocation cannot remove copies already
  downloaded by a recipient.
- Use synthetic content only when labelled as demo/synthetic. Do not claim
  regulatory compliance or live integrations without verification.
