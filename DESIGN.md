# Design Brief: Cascade Control Tower

**Purpose**: Real-time logistics command center for hub monitoring, crisis management, and capacity optimization. Operators require dense data, instant visual alerts, and precise control under pressure.

**Tone**: Industrial minimalism with brutalist precision — no decoration, 100% function. Dark command center aesthetic inspired by aircraft cockpits.

**Differentiation**: Alert color coding (yellow/orange/red) as signature detail. Operators instantly recognize hub status at a glance. Cyan-blue accents used sparingly for active states and CTAs.

## Palette (Dark Mode Only)

| Token | OKLCH | Purpose |
| --- | --- | --- |
| background | 0.10 0 0 | Deepest charcoal base |
| card | 0.14 0 0 | Elevated surfaces for data cards |
| surface | 0.20 0 0 | Secondary elevated regions |
| foreground | 0.94 0 0 | Primary text (white-gray) |
| muted-foreground | 0.58 0 0 | Secondary text (dim gray) |
| primary (accent) | 0.68 0.15 200 | Cyan-blue for active/highlights |
| alert-yellow | 0.75 0.20 80 | 70% capacity indicator |
| alert-orange | 0.67 0.24 45 | 85% capacity indicator |
| alert-red | 0.67 0.22 25 | 95% capacity indicator |
| border | 0.25 0 0 | Subtle dividers |

## Typography

| Layer | Font | Scale | Usage |
| --- | --- | --- | --- |
| Display | Space Grotesk | 28–32px, 700 | Page titles, sidebar labels |
| Body | Nunito | 14–16px, 400–500 | Body copy, form labels |
| Mono | JetBrains Mono | 12–14px, 400 | Metrics, chart labels, timestamps |

## Structural Zones

| Zone | Treatment | Height | Notes |
| --- | --- | --- | --- |
| Header | bg-card, border-b, shadow-subtle | 64px | Cascade branding + timezone |
| Sidebar | bg-card, border-r, sticky | Full height | Multi-tab nav (6 tabs), icon + label |
| Main Content | bg-background | Viewport height | Card-based grid, 2–4 columns |
| Data Card | bg-card, border, shadow-elevation | 160–240px | Dense metrics, status badges |
| Footer | bg-muted/10, border-t | 48px | Timestamp, connection status |

## Spacing & Rhythm

- **Card gaps**: 16px (grid), 8px (inner padding)
- **Type scale**: 12/14/16/18/24/28/32px
- **Sidebar width**: 240px (expanded), 64px (collapsed)
- **Border radius**: 4px (elements), 0px (strict geometry)

## Component Patterns

- **Alert badges**: Color-coded rings + label ("Yellow Alert", "Orange Alert", "Red Alert")
- **Metric cards**: Title / Large Number / Sparkline / Status Badge
- **Status indicators**: Dot + label + trend (↑/↓)
- **Interactive slots**: Hover state = border-primary + shadow-elevation
- **Buttons**: Primary (cyan bg) / Secondary (muted border) / Destructive (red), 32px height

## Motion

- **Transition default**: 0.3s cubic-bezier(0.4, 0, 0.2, 1) on all interactive elements
- **Metric pulse**: Soft pulse on high-alert cards (opacity 0.8 → 1, 2s loop)
- **Slot booking**: Slide-in overlay (300ms)

## Constraints

- **Color precision**: No warm tones (grays only). Alert colors are non-negotiable.
- **Data density**: Max 2 blank lines between sections. Min 8px padding in cards.
- **No decoration**: No gradients, no glows, no rounded corners >4px.
- **Accessibility**: AA+ contrast maintained across all alert colors on dark backgrounds.

## Signature Detail

**Alert color hierarchy** — the visual system's core: Yellow (70%) warns of impending load; Orange (85%) triggers remediation; Red (95%) activates crisis playbook. This trilogy is immediately legible to operations teams.
