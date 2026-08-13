# Fundbox design system

Modern · cute · elegant · premium · personal. Persian-first, RTL, mobile-first.
Every value below is a CSS variable in `src/app/globals.css`. **Never write a raw
color in a component** — use tokens and component variants.

## Color tokens

All colors are `oklch`. Light values on `:root`, dark on `.dark`.

| Token                                | Role                        |
| ------------------------------------ | --------------------------- |
| `--background` / `--foreground`      | page canvas and body text   |
| `--surface`, `--surface-2`           | raised panels, inset rows   |
| `--card` / `--card-foreground`       | card surfaces               |
| `--muted` / `--muted-foreground`     | inset chips, secondary text |
| `--primary` / `--primary-foreground` | violet brand action         |
| `--accent` / `--accent-foreground`   | mint secondary action       |
| `--gold`, `--mint`                   | asset-flavored accents      |
| `--border`, `--input`, `--ring`      | outlines and focus          |
| `--success`, `--warning`, `--danger` | status                      |

**Status colors:** `--success` confirmations, `--warning` stale prices and offline,
`--danger` destructive actions and validation errors.

**Asset / fund colors** come from `COLOR_PALETTE` in `src/lib/assets.ts` (12 curated
hues). A box's color is reused for its card accent, chart segment, and fund
representation. The invested portion always uses the **same color at reduced
opacity** (`${color}1f`–`${color}80`), never a different hue.

## Typography

Vazirmatn (`--font-sans`), loaded via `next/font`. Weights: 400 body, 600 emphasis,
800 headings. Scale: `text-2xl` page titles, `text-base` card titles, `text-sm` body,
`text-xs` meta. Financial figures use the `.num` utility: tabular numerals, LTR
isolation inside RTL text.

## Spacing, radii, shadows

- Spacing: Tailwind 4-point scale. Card padding `p-4` mobile, `p-5` desktop; section gap `gap-3`.
- Radii: `--radius-card` 1.5rem, `--radius-field` 1rem, `--radius-pill` 999px.
- Shadows: `--shadow-soft` resting cards, `--shadow-lifted` sheets and dialogs,
  `--shadow-glow` primary buttons (primary-tinted).

## Glass surfaces

`@utility glass` — translucent background, hairline border, 18px blur + saturation.
Used for the nav bars, KPI cards, login card, and the install banner. Never stack
two glass layers directly.

## Components

- **Buttons** (`ui/button.tsx`): variants `primary`, `accent`, `soft`, `outline`,
  `ghost`, `danger`, `glass`; sizes `sm | md | lg | icon | block`; optional `pill`.
  All sizes meet the 44px touch target. `loading` shows a spinner and sets `aria-busy`.
- **Inputs** (`ui/field.tsx`): always labelled, `aria-invalid` + `aria-describedby`
  on error, optional suffix slot (used by the "همه" button). Numeric fields are `dir="ltr"`.
- **Cards** (`ui/card.tsx`): `Card`, `CardHeader`, `CardTitle`, `CardMeta`, `Skeleton`.
  Optional `glass`. Asset cards carry a 1.5px top bar in the box color.
- **Bottom sheets / dialogs** (`ui/sheet.tsx`): one Radix Dialog that renders as a
  bottom sheet under `sm` (drag handle, safe-area padding) and a centred dialog above
  it. Focus trap, `Esc` to close, labelled close button.
- **Tabs** (`ui/tabs.tsx`): pill track for Financial / Activity history.
- **Charts**: donut (`charts/portfolio-donut.tsx`) uses box colors and is always
  paired with a readable legend list — the chart is decorative, the list is the data.
  Fund targets use a cylindrical tank with layered gradients, glass highlight, and a
  slow liquid animation.
- **3D SVG** (`components/illustrations.tsx`): layered gradients, a soft ground
  ellipse, a white highlight pass. No flat clipart, no raster placeholders.

## Motion

`animate-rise` (0.4s, `cubic-bezier(0.22,1,0.36,1)`) for entrances,
`animate-liquid` for fund fill, `skeleton` shimmer for loading. Buttons scale to
0.98 on press. Everything collapses under `prefers-reduced-motion: reduce`.

## Dark mode

Both themes are designed, not derived. Dark uses a deep indigo canvas, alpha borders,
and heavier shadows. Theme is chosen in Profile, persisted in `localStorage`
(UI preference only), and defaults to the system setting. `ThemeScript` applies it
before paint to prevent a flash.

## Responsive

Breakpoints: base (mobile, primary), `sm` 640, `lg` 1024. Mobile gets fixed bottom
navigation, single-column cards, sticky sheet actions, and safe-area padding. Desktop
gets a glass header, a `max-w-6xl` container, and 2–3 column grids. Desktop is
re-composed, never a stretched phone layout.

## Accessibility

Visible `:focus-visible` ring on every interactive element, 44px minimum targets,
labels on all inputs, `role="alert"` for errors, `aria-live` for the offline banner,
`aria-current` on nav items, chart data duplicated as text, AA contrast in both themes,
and full reduced-motion support.
