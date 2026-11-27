# O Rent — Design system

Established during an impeccable `polish` pass. The app is **Operate mode**
throughout, including the home page (it's an entry point into tasks, not a
marketing page) — earned familiarity over expression, restrained color,
consistency screen to screen.

## Locale is the first constraint

Hebrew/RTL is the **default** locale, not a secondary one (see
`src/i18n/`). Design and verify in Hebrew first, then check English/LTR.
Never hardcode UI copy — use `next-intl` (`useTranslations`/`getTranslations`)
against `messages/he.json` / `messages/en.json`, following the existing
nested-by-feature key structure. Listing titles/descriptions and review
comments are user-generated content and are never run through translation.

Any icon that implies direction (chevron, arrow) needs to visually flip
under `dir="rtl"` — prefer an icon that's symmetric, or flip explicitly with
Tailwind's `rtl:` variant / CSS logical properties. Most of this app's
current icons (star, check, clock, etc.) are direction-neutral.

## Typography

One family: **Rubik** (`next/font/google`, `subsets: ["latin", "hebrew"]`),
wired in `src/app/layout.tsx` as `--font-rubik` → Tailwind's `font-sans`.
Chosen because it has genuine Hebrew hinting, not just Latin with a Hebrew
fallback. Don't add a second family; data/numeric alignment uses
`tabular-nums`, not a monospace face.

Fixed rem scale (no fluid/clamp sizing — this is product UI, viewed at
consistent DPI). Default Tailwind text sizes are fine: `text-sm` for
controls/body, `text-lg`/`text-xl`/`text-2xl` for page/section headings.

## Color tokens (`src/app/globals.css`, Tailwind `@theme`)

Semantic tokens, each with a light and dark value — use the token names
below, never raw `zinc-*`/`gray-*` utilities for new or touched code:

| Token | Use |
|---|---|
| `bg-background` / `text-foreground` | page background / default text |
| `bg-surface` | cards, inputs, popovers — the raised layer |
| `bg-surface-muted` | secondary panels, the locale switcher track, badges |
| `border-border` | all hairline borders |
| `text-muted-foreground` | secondary/caption text — never literal `gray` |
| `bg-accent` / `text-accent-foreground` | primary actions, current selection |
| `text-accent` / `bg-accent-muted` | links, accent badges, rating stars |
| `text-success` / `bg-success-muted` | completed, confirmed-positive states |
| `text-warning` / `bg-warning-muted` | pending/awaiting-action states |
| `text-danger` / `bg-danger-muted` | destructive actions, errors, disputes |

Accent is a warm wine/berry tone — used for primary buttons, links, focus,
selection, and status only, never as page decoration. Everything else stays
restrained neutral (the Operate-mode floor).

## Components (`src/components/ui/`)

Shared primitives — **use these, don't hand-roll another `className` string
for the same control.** If a page's existing code has an inline
`rounded border border-zinc-300 px-3 py-2 ...` input or
`rounded bg-zinc-900 ...` button, replace it with these:

- `Button` (`button.tsx`) — `variant`: `primary | secondary | danger | ghost`.
  For a `<Link>` styled as a button, use the exported `buttonClassName(variant)`
  helper so it stays pixel-identical to the real button.
- `Input` / `Textarea` / `Select` / `Label` / `FieldError` (`input.tsx`).
- `Badge` (`badge.tsx`) — `tone`: `neutral | accent | success | warning | danger`.
  `bookingStatusTone(status)` maps a booking status string to the right tone;
  use it instead of inventing a new mapping per page.
- `RatingStars` (`rating-stars.tsx`) — draws real star icons (lucide-react).
  **Never** render rating as a repeated `"★"` text character.

Icon library: **lucide-react**, already installed. One stroke width
(`strokeWidth={1.5}` by default on most icons at this size) across the app —
don't mix icon sets, don't use emoji or Unicode symbols as icons.

If a page genuinely needs a primitive variant that doesn't exist yet, add it
to its own component file rather than editing the shared files out from
under a parallel pass — flag it in your report so it can be consolidated
later.

## States and interaction

Every interactive control needs: default, hover, focus (global
`:focus-visible` in `globals.css` already themes this — don't re-add a focus
ring per component), disabled, and, where relevant, loading/error states.
Transitions on interactive elements: 150–250ms, `transition-colors` is
usually enough — no page-load choreography, no decorative motion.

## What this pass does NOT change

Behavior, routing, server actions, validation logic, copy with factual
claims (pricing math, legal text, error semantics), and the booking status
machine are all out of scope — this is a visual/structural polish of
existing, working flows, not a rebuild. If a page's underlying UX pattern
seems genuinely wrong (not just under-styled), say so in the report rather
than quietly redesigning the flow.
