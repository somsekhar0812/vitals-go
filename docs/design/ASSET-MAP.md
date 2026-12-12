# VitalsGo traveler asset map

**Status: planned.** No approved image files are currently present in
`docs/design/references/` or in the checked-in design directory. The supplied
visual reference is described here at the level of visual direction only; do
not embed, trace, reproduce, or treat it as an asset source.

## Reference description

The reference direction calls for teal/aqua action colors against warm neutral
and peach backgrounds, rounded card surfaces, and accessible, readable
typography. Use this as a broad mood and component cue. The reference image
itself is not available as a local file in the checked project tree, so exact
colors, image subjects, composition, typography, and spacing have not been
sampled or verified. See `DESIGN-SYSTEM.md` for proposed tokens and layout
guidance; values there are explicitly proposed, not reference-extracted.

## Asset inventory

| Asset group | Current status | Intended use | Guidance |
| --- | --- | --- | --- |
| Traveler logo / wordmark | No approved file found | App shell, welcome, account entry | Obtain the product-owned vector and clear-space/minimum-size rules; do not redraw a reference mark. |
| Hospital and clinician imagery | No approved files found | Hospital/doctor result and detail cards | Use licensed, approved, authentic assets only; otherwise use a neutral, original placeholder with a text label. Never imply a depicted clinician is a listed provider. |
| Accommodation photography | No approved files found | Property cards and details | Use licensed property-specific images with truthful captions; label demo inventory and imagery where applicable. |
| Medical-document thumbnails | No approved files found | Locker list/detail | Prefer document-type icons and metadata over thumbnails of sensitive records. Never use real patient documents in fixtures or screenshots. |
| Navigation and status icons | No product icon set found | Primary navigation, actions, statuses | Use one consistent licensed icon family; pair status icons with text and accessible names. |
| Illustrations / empty states | No approved files found | Empty, onboarding, and help states | Commission or create original, simple illustrations; retain a text-first explanation and action. |
| Typography files | No approved font files found | Application text | Use the system-first font stack in `DESIGN-SYSTEM.md`; add a bundled font only after license and performance review. |

## Usage and accessibility rules

- Do not hotlink or copy images from the reference, competitor products,
  search results, social media, provider sites, or other unapproved sources.
  Confirm ownership, license, attribution, and permitted use before adding any
  asset.
- Keep assets in the application-owned asset location when implementation
  begins. Record each approved asset's filename, source/owner, license or
  permission, intended screens, and review date in this map.
- Use SVG for simple owned marks/icons and appropriately sized compressed
  raster formats for photography. Provide responsive variants and avoid
  shipping oversized originals to mobile clients.
- Provide concise alternative text for meaningful images; use empty alt text
  for purely decorative imagery. Do not repeat adjacent card text in alt text.
- Preserve subject and focal point in responsive crops. Provide a stable
  neutral placeholder and explicit loading/error state when media is absent.
- Never include personal health information, identifiable patient imagery,
  secrets, or private file URLs in assets, alt text, fixtures, or screenshots.

## Candidate asset records

Add records here only after an approved file is supplied. Suggested entry:

| Filename | Description / screens | Source and rights | Alt text / decorative | Status |
| --- | --- | --- | --- | --- |
| _Pending approval_ | _Not assigned_ | _Not supplied_ | _Not applicable_ | Planned |
