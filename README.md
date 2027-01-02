# SK ARCHI STUDIO

Design. Visualize. Experience.

## Included in this build
- Responsive 2D drawing workspace: select, wall, line, rectangle, circle, door, window, stairs and room label tools.
- Starter measurement display in feet/inches and meters.
- Undo/redo, grid, zoom, object properties, duplicate and delete.
- Local project save/open/delete using browser localStorage.
- 1BHK and 2BHK starter templates.
- SVG and PDF export.
- Three.js orbitable 3D preview and a basic interior preview.
- PWA manifest and app icon.

## Important limitations
This is an early design tool, not a professional CAD or engineering application. The scale is provisional: 20 canvas pixels = 1 foot. Calibrate it against a known real-world dimension before relying on measurements. The 3D preview is a simple visualization generated from drawn objects; it does not yet perform architectural wall openings, structural calculations, photorealistic rendering, or a true first-person walkthrough. Projects are stored in the current browser/device and are not cloud-synced.

## Run locally
```bash
npm install
npm run build
npm run dev
```

GitHub Pages deployment is configured in `.github/workflows/deploy.yml`.
