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

The staff size is set with `staffSpace`, the distance in px between two adjacent staff lines. The default is `16`:

```ts
scoreStorm.setLayout(new FlowLayout({ staffSpace: 12.8 }))
```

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

The staff size is also in millimetres. `staffSpace` is the distance between two adjacent staff lines and defaults to `1.75` mm, which gives a 7 mm staff. It scales with the page, so the score looks the same at any window size:

```ts
scoreStorm.setLayout(new PageLayout({ staffSpace: 2 }))
```
