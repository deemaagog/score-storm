---
sidebar_position: 11
---

# Layouts

Score Storm uses layouts to determine how to render the score.

There are two types of layouts:

- Flow layout ( aka single page continuous layout )
- Page layout ( multi page layout )

## Flow layout (default)

Flow layout is a single page continuous layout. It is ideal for rendering scores that are not too long.

## Page layout

Page layout is a multi page layout. Typically used in musical notation editors.

Usage:

```ts
const scoreStorm = new ScoreStorm()
scoreStorm.setLayout(new PageLayout())
```

The page is A4 with 15 mm margins by default. Page size and margins are set in millimetres:

```ts
scoreStorm.setLayout(
  new PageLayout({
    pageSize: { width: 216, height: 279 }, // US Letter
    margins: { top: 20, bottom: 20 }, // left and right stay 15
  }),
)
```

The page is scaled to fill the container width, and the margins scale with it.
