# Design

## Product Frame

AI 游戏 NPC 小镇 is a product-style prototype. The first screen is the usable simulator: canvas town on the left, NPC inspector and event log on the right.

## Mood

Sunlit strategy-board town: crisp interface, small animated figures, readable state panels, and a few warm moments when relationships change.

## Color

Use OKLCH tokens only.

```css
:root {
  --bg: oklch(1 0 0);
  --surface: oklch(0.972 0.009 113);
  --surface-strong: oklch(0.935 0.018 113);
  --ink: oklch(0.205 0.032 152);
  --muted: oklch(0.44 0.03 152);
  --line: oklch(0.875 0.018 113);
  --primary: oklch(0.64 0.145 113);
  --primary-strong: oklch(0.47 0.12 113);
  --accent: oklch(0.59 0.17 30);
  --info: oklch(0.58 0.13 238);
  --danger: oklch(0.56 0.18 24);
  --success: oklch(0.57 0.13 145);
}
```

## Typography

Use a single system sans stack. Product UI labels stay compact and stable. Headings use weight and spacing, not oversized display treatment.

## Layout

Desktop: top toolbar, two-column main shell with a large canvas and a fixed inspector. Mobile and narrow screens stack the inspector below the simulation. Panels use 8px radii, clear borders, and no nested card treatment.

## Components

- Toolbar: play, step, speed, and scenario controls.
- Canvas stage: Phaser simulation with buildings, roads, NPC markers, names, and transient speech.
- Inspector: selected NPC identity, personality traits, current schedule, memories, relationship bars.
- Event log: newest simulation events first, with concise cause and effect text.

## Motion

Movement lives mostly inside Phaser. CSS transitions are short, 150-220 ms, for buttons and selected states. Reduced motion removes nonessential UI transitions while preserving simulation function.
