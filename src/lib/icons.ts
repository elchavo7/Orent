import {
  Calendar,
  Clock,
  Gem,
  Hash,
  Lamp,
  LayoutGrid,
  MapPin,
  Mic,
  Package,
  Palette,
  PartyPopper,
  Plug,
  Ruler,
  Shirt,
  ShieldCheck,
  Sparkles,
  Speaker,
  Tag,
  Tent,
  Wine,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// Icon names that category data may reference (categories.schema_definition
// `icon` on the category and on each field). Categories are data, so their
// icons are too — but resolved through this fixed registry so a typo or an
// unknown name in the DB falls back gracefully instead of breaking a render,
// and only these icons are ever bundled.
export const ICONS = {
  calendar: Calendar,
  clock: Clock,
  gem: Gem,
  grid: LayoutGrid,
  hash: Hash,
  lamp: Lamp,
  "map-pin": MapPin,
  mic: Mic,
  package: Package,
  palette: Palette,
  party: PartyPopper,
  plug: Plug,
  ruler: Ruler,
  shield: ShieldCheck,
  shirt: Shirt,
  sparkles: Sparkles,
  speaker: Speaker,
  tag: Tag,
  tent: Tent,
  wine: Wine,
  wrench: Wrench,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function resolveIcon(name: string | null | undefined, fallback: LucideIcon = Tag): LucideIcon {
  return (name && (ICONS as Record<string, LucideIcon>)[name]) || fallback;
}
