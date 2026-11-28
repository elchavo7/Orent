# O Rent — Design system (full)

Direction: an Airbnb-level calm marketplace. White canvas, generous
whitespace, photography-first listing cards, one confident petrol-blue accent,
soft rounded geometry, hairline borders, very few shadows (only floating
things: search pill, sticky booking card, menus, hovered cards). No gradients,
no glassmorphism, no decorative icons, no emoji.

## Locale is the first constraint

Hebrew/RTL is the **default** locale (see `src/i18n/`). Design and verify in
Hebrew first, then English/LTR. Never hardcode UI copy — use `next-intl`
against `messages/he.json` / `messages/en.json`. Every primitive below takes
its visible/accessible text as props for exactly this reason. Listing titles,
descriptions and review comments are user content — never translated.

Use logical utilities only: `ms-/me-/ps-/pe-/start-/end-/text-start`. Any
directional icon (chevron, arrow) flips with `rtl:-scale-x-100`.

## Typography

One family: **Rubik** (`--font-rubik` → `font-sans`), real Hebrew hinting.
Body is 16px / 1.5 (set on `body`). Hierarchy by size + weight, not color:

| Role | Classes |
|---|---|
| Page title | `PageHeader` (26px → 32px, semibold, tracking-tight) |
| Section title | `text-xl sm:text-[1.375rem] font-semibold` (20–22px) |
| Body | `text-base` (16px) or `text-[0.9375rem]` (15px, cards) |
| Meta / caption | `text-sm text-muted-foreground` (14px) |
| Numbers | add `tabular-nums` |

Headings get `text-wrap: balance` and line-height 1.25 globally.

## Tokens (`src/app/globals.css`)

Raw values on `:root`, dark values under `prefers-color-scheme: dark`,
exposed to Tailwind via `@theme inline`. Never use raw `zinc-*`/`gray-*`.

| Token / utility | Light | Dark | Use |
|---|---|---|---|
| `bg-background` | #ffffff | #141414 | page canvas |
| `text-foreground` | #222222 | #f2f2f2 | default text, focus ring, active tab |
| `bg-surface` | #ffffff | #1f1f1f | cards, inputs, menus |
| `bg-surface-muted` | #f7f7f7 | #262626 | hover fills, info alerts, segmented track |
| `text-muted-foreground` | #6a6a6a (5.4:1) | #a3a3a3 | meta / captions |
| `border-border` | #dddddd | #333333 | hairlines: cards, dividers |
| `border-border-subtle` | #ebebeb | #2a2a2a | faintest separators |
| `border-border-strong` | #8f8f8f (3.2:1) | #6b6b6b | form-control edges, secondary button |
| `bg-accent` / `text-accent` | **#0e6ba8** | #5ab0f0 | primary CTA, search button, links, active |
| `text-accent-foreground` | #ffffff (4.6:1) | #1a0a0d (7:1) | text on accent |
| `bg-accent-hover` | #b8263e | #ff8a99 | accent hover; AA text on accent-muted |
| `bg-accent-muted` | #fff0f2 | #3a1a20 | accent badge fill, selection |
| `success` / `-muted` | #1f7a4d / #e8f5ee | #6fcf9b / #16291f | completed |
| `warning` / `-muted` | #8a5a12 / #fdf3e1 | #e3b05c / #2c2110 | pending / needs action |
| `danger` / `-muted` | #c13515 / #fdeeea | #f08a7a / #2e1512 | errors, destructive, disputes |

Accent is for action and state only — never decoration, never large fills.
On `bg-accent-muted`, put text in `text-accent-hover` (AA), not `text-accent`.

**Shadows** (`shadow-card`, `shadow-float`, `shadow-menu`, also `var(--shadow-*)`):
- `shadow-card` — hovered card / small pill over a photo.
- `shadow-float` — search pill, sticky booking card (`Card elevated`).
- `shadow-menu` — dropdowns/popovers (`Menu`).
Nothing else gets a shadow. Static cards use a hairline border.

**Radius**: `rounded-lg` (8px) buttons + inputs · `rounded-xl` (12px) images,
alerts, menus · `rounded-2xl` (16px) cards, gallery outer corners ·
`rounded-full` search bar, chips, avatars, segmented control.

**Motion**: 150–250ms ease-out on color/shadow/transform. `animate-fade-in`
(200ms opacity) and `animate-menu-in` (160ms scale .96→1 + fade). Card hover:
image `scale-[1.03]`. Buttons press to `scale-[0.98]`. `prefers-reduced-motion`
neutralises all animation/transition globally — no per-component work needed.

**Focus**: global `:focus-visible` = 2px `foreground` outline, 2px offset
(follows each element's radius). Don't add per-component rings. Exception:
form controls replace it with a 2px foreground border (Airbnb style).

**Layout**: `Container` = `max-w-7xl`, side padding 24px → 40px (md) → 80px
(xl). Pages are full width inside it, not narrow centred columns; forms use
`Container size="narrow"`.

## Components (`src/components/ui/`)

Use these; don't hand-roll a class string for the same control. All are
server-component-safe except `Menu` (client). Need a new variant? Add it here
and document it, don't fork it in a page.

### Button — `button.tsx`
`Button` props: native button props + `variant?: "primary"|"secondary"|"danger"|"warning"|"ghost"|"link"` (default primary), `size?: "sm"|"md"|"lg"` (32/40/48px, default md). `type` defaults to `"button"`.
`buttonClassName(variant?, className?, size?)` — for `<Link>` styled as a button. Also exported: `buttonBase`, `buttonVariants`, `buttonSizes`, types `ButtonVariant`, `ButtonSize`.
Rules: one primary per view region; main CTA (book, submit, publish) is `size="lg"` and often `w-full`. `secondary` = white with strong border. `link` = inline underlined text action (no padding). `danger` for destructive confirmations only.

### Input / Textarea / Select / Label / FieldError — `input.tsx`
48px, `rounded-lg`, `border-border-strong`, focus = 2px foreground edge. Set `aria-invalid` to get the danger edge (Field does it for you). `Label` and `FieldError` accept `className`/`id`. `fieldBase` exported for odd controls (e.g. a date input in a custom wrapper).

### Field — `field.tsx`
`<Field label htmlFor hint? error? className?>{control}</Field>` — stacks label, control, hint, error. Injects `id`, `aria-describedby` and `aria-invalid` into a single child control. Prefer this over manual Label+Input+FieldError for new/touched forms.

### Badge — `badge.tsx`
`<Badge tone?="neutral"|"accent"|"success"|"warning"|"danger" className?>`. Small pill. `bookingStatusTone(status)` is the only status→tone mapping.

### RatingStars / RatingInline — `rating-stars.tsx`
`RatingInline({ rating, count?, label?, className? })` — the default: one small filled star + `4.9 (12)`; pass a translated `label` for screen readers. `RatingStars({ rating, size? })` — five stars, for review lists only. Never a text "★". No rating shown when there are no reviews (no fake ratings).

### Container — `container.tsx`
`<Container as?="div" size?="default"|"narrow" className?>`. Every page's outer width wrapper (and the header's inner row).

### PageHeader — `page-header.tsx`
`<PageHeader title description? actions? className?>` — the page `<h1>` block; actions sit at the end edge on ≥sm.

### Card — `card.tsx`
`<Card as? padding?="none"|"sm"|"md"|"lg" elevated? className?>` — `rounded-2xl` surface with hairline border. `elevated` = shadow-float (sticky booking card only). Don't nest cards; don't wrap listing tiles in cards.

### Avatar — `avatar.tsx`
`<Avatar name size?="sm"|"md"|"lg" label? className?>` (32/40/56px) — initial-letter circle from a name or email (`avatarInitial()` exported). Decorative unless `label` is passed.

### EmptyState — `empty-state.tsx`
`<EmptyState icon? title description? action? actionHref? actionLabel? className?>` — empty lists / no results. Title says what's missing, description what fills it, one action.

### Divider — `divider.tsx`
`<Divider spacing?="none"|"md"|"lg" className?>` — hairline `<hr>` between detail-page sections.

### ListingCard — `listing-card.tsx`
`<ListingCard href title imageUrl subtitle? price perDayLabel badge? className?>` — whole tile is one link. 4:3 photo `rounded-xl`, no border, `ImageOff` fallback, hover scale. `subtitle` = "category · area"; `price` is pre-formatted (e.g. `₪120`), `perDayLabel` translated ("ליום"). `badge` = real data only (category). Grid: `grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.

### Tabs / SegmentedControl — `tabs.tsx`, `segmented-control.tsx`
Both link-based: `items: NavItem[]` (`{ href, label, active? }`), `label` (nav aria-label), `className?`. `Tabs` = underline tabs for page sections; `SegmentedControl` = pill switcher for 2–4 views/filters. Active item gets `aria-current="page"`.

### Menu — `menu.tsx` (client)
`<Menu trigger triggerLabel? triggerClassName? items align?="start"|"end" menuClassName?>`. `items: MenuItem[]`:
`{ href, label, tone?, emphasis? }` (link) · `{ type: "button", label, onSelect }` · `{ type: "form", label, action }` (server action, e.g. sign out) · `{ type: "separator" }`.
Closes on outside click, Escape (focus back to trigger), Tab, selection; ↑/↓/Home/End move focus. Used for the header user menu.

### Alert — `alert.tsx`
`<Alert tone?="info"|"success"|"warning"|"danger" title? icon?(LucideIcon|false) action? className?>{body}</Alert>` — inline status (form result, verification gate, booking notice). Danger announces (`role="alert"`). Not for toasts.

Icons: **lucide-react** only, `strokeWidth={1.5}` (1.75 at 20px in alerts), `aria-hidden` when next to text.

## States and interaction

Every interactive control: default, hover, focus-visible, disabled, and where
relevant loading/error. No page-load choreography, no decorative motion.

## Out of scope for visual passes

Behaviour, routing, server actions, validation logic, pricing math, legal
copy, and the booking status machine. If a page's UX pattern seems wrong (not
just under-styled), say so in the report instead of redesigning the flow.
