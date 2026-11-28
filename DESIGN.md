# O Rent — Design system

Airbnb-calm marketplace: white canvas, photo-first cards, one petrol-blue accent
(`#0E6BA8`, petrol blue), hairline borders, shadows only on floating things. Hebrew/RTL is
the default — logical props (`ms-/pe-/start-/end-`) only. No hardcoded copy:
components take translated strings as props.

<!-- impeccable:design-map -->
Map: src/app/globals.css (tokens: colors, border-strong, shadow-card/float/menu, radius, animate-fade-in/menu-in)
Map: src/components/ui/ (Button, Input/Field, Badge, Rating*, Container, PageHeader, Card, Avatar, EmptyState, Divider, ListingCard, Tabs, SegmentedControl, Menu, Alert)
Map: src/i18n/
Map: messages/he.json
Map: messages/en.json
Map: src/app/layout.tsx
Full: .impeccable/design-full.md (tokens table, every component's props + usage rules)
