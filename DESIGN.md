# Cafe Pos design system

Cafe Pos serves the person taking the next order, the kitchen preparing it,
and the owner closing the day. Its look comes from green enamel, matte slate,
porcelain, and the existing café photography. POS, kitchen, and floor controls
stay compact and direct. Management and reporting screens leave more room for
labels, status and comparisons.

## Color

| Role | Night shift | Day shift |
| --- | --- | --- |
| Canvas | `#121c20` | `#eef3f1` |
| Main surface | `#1b282d` | `#fcfefd` |
| Text | `#edf4f1` | `#1a2628` |
| Primary action | `#90d9be` | `#216756` |
| Outline | `#34464c` | `#d4e0dd` |
| Sidebar | `#152226` | `#152226` |

Use the semantic Tailwind or Material theme tokens. Green identifies primary
actions and completed work, amber identifies requests that need attention, blue
identifies information and work in progress, and red identifies errors.
Pair color with a visible state label. Keep the receipt preview paper and ink
tokens independent of app appearance.

## Type and layout

- Space Grotesk is the web heading and display face. Hanken Grotesk handles
  controls, labels, and prose. Use tabular figures for totals and JetBrains
  Mono where identifiers need a fixed width.
- The workspace keeps one responsive shadcn navigation rail. Large screens
  have space for the rail and two- or four-column panels. Small screens use the
  same authorized navigation in a drawer and stack the content.
- The shared page heading separates a short title, context and actions from the
  work surface. Keep contextual controls close to the data they change.
- Counter cards emphasize product name and price. The cart anchors the sale
  actions. Kitchen lanes and floor positions use a colored edge with text
  for order or table state. Billing gives the due amount its own surface.
- Public pages use a lighter hierarchy shared by access, guest ordering and
  tracking, checkout, payment return and pricing. Sign-in gives the existing
  café photograph its own column on desktop and a compact crop on phones.
- Flutter uses the same semantic colors and shape scale through Material theme
  and shared surfaces. Phone navigation stays at the bottom and the tablet
  layout uses a rail.

## Implementation and verification

The web entry points are `frontend/src/design-system/` and the shared
components under `frontend/src/components/common/`. App colors and surfaces
live under `app/lib/core/design_system/` and `app/lib/core/design/`.
Existing Base UI primitives, endpoints, permission rules, and financial
calculations are reused.

Use the browser route layout suite in
`frontend/test/e2e/route-design.spec.ts` to check the public, tenant, outlet,
staff role, and platform routes at desktop and phone widths. Run the existing
browser workflow tests and Flutter widget tests when changing shared controls.
