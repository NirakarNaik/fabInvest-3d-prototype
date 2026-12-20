# FabInvest × Soulace Villas — Interactive 3D Investor Preview (Trial Prototype)

An illustrative, lightweight **3D villa walkthrough & investor decision prototype** built for outreach/pitching to **FabInvest** (`fabinvest.in`).

## Project Used
Based on publicly listed specs for **Soulace by Modern Spaaces** (`https://fabinvest.in/soulace/`) — FabInvest's *100% exited* villa deal on Sarjapur Road, Bangalore:
- **Sample Villa**: ~3,387 sq.ft built-up on ~1,809 sq.ft plot (**G+2 floors + Sky Terrace**)
- **Layout**: Illustrative 4 BHK with **Private Internal Lift**, internal floating staircase, Living Hall, Kitchen & Dining, Guest Suite, Master Suite + Balcony, Family Lounge, Home Office/Bed 4, Media Lounge, and Pergola Sky Terrace
- **Deal Context**: ₹12.25 Cr raise · ₹25L min slot · ~1 yr tenure · ~16–18% projected / ~18% reported exit ROI

> **Note**: No floorplans are published on `fabinvest.in/soulace/`. The room layout, dimensions, and furniture are **illustrative architectural concepts** created strictly for demonstration purposes.

## Features Included
- **3 Viewing Modes**:
  - **Dollhouse** — Orbit, zoom, pan around the full G+2 villa and landscaped plot
  - **Walk Inside** — Eye-level (`1.65 m`) navigation with `WASD` / Arrow keys + drag-to-look + room jump dock
  - **Exploded View** — Smoothly separates Ground, 1st Floor, 2nd Floor, and Roof layers
- **Floor Isolation Rail**: `All`, `G`, `1F`, `2F` + camera reset
- **Day / Dusk Lighting Toggle**: Crisp daylight vs. twilight with glowing interior & terrace lamps
- **Investor Hotspots**: Clickable 3D pins explaining value/resale drivers (not just decor)
- **Collapsible Investor Deal Brief**:
  - **Overview** (metrics, End-Buyer vs. FabInvest SPV comparison, public facts)
  - **Slot Calc** (interactive ₹25L–₹2 Cr calculator with pool share & approx. sq.ft exposure)
  - **Checklist** (5-point investor confidence check)

## How to Run
Just **double-click `index.html`** in any modern browser (Chrome, Edge, Safari, Firefox) — **zero build tools or `npm install` required**.

> Requires an active internet connection to load `Three.js` r128 from CDN (`cdnjs` / `jsdelivr`).

## Files
- `index.html` — Layout, UI overlays, Three.js CDN imports
- `styles.css` — Responsive glassmorphic architectural HUD styling
- `app.js` — Procedural 3D villa geometry, textures, furniture, lighting, camera transitions, walkthrough controls, hotspots, and investor calculator
