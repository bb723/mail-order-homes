# Mail Order Homes

Product preview site for **The Kennebec** — a 2 bed / 1 bath, 768 sq ft (24'×32') home you can order.

**Live site:** https://bb723.github.io/mail-order-homes/

## What's here

| Page | What it does |
|---|---|
| `index.html` | Landing page — hero renderings with a Gable ↔ Monoslope look switcher |
| `floorplan.html` | Black & white vector floor plan (`assets/floorplan.svg`, downloadable) |
| `walkthrough.html` | First-person Matterport-style walkthrough (WASD + mouse, touch supported), furnished/unfurnished toggle |
| `dollhouse.html` | Orbitable 3D dollhouse — roof lifts off to look down into the plan, look switcher, auto-spin |

## How it works

- **One source of truth:** `js/home.js` procedurally builds the entire home in Three.js from the same wall coordinates as the SVG floor plan (1 SVG px = 1/20 ft). Both 3D viewers import it, so the plan, walkthrough, and dollhouse always match.
- **No build step.** Plain static HTML + ES modules; Three.js loads from CDN via import map. Open `index.html` from any static server.
- Hero images in `assets/` are AI-generated 3D renderings of the two looks.

## Local dev

```
python -m http.server 8000
# then open http://localhost:8000
```

(Any static server works — ES modules just can't load from `file://`.)

## Adding a new home design

1. Draw the plan as an SVG in `assets/` (20px = 1ft).
2. Mirror the wall runs/openings in a new builder in `js/` (see `buildHome()` — walls are declared as runs with door/window openings).
3. Add hero renderings for each look and wire up a new set of pages.

---
Concept previews only — not for construction.
