# SK ARCHI STUDIO — V1.0 foundation

A static React + TypeScript + Vite starter for GitHub Pages.

## Included in this foundation
- Responsive workspace shell
- Basic 2D drawing canvas with line, wall, rectangle and circle tools
- Select and delete objects
- Zoom controls, grid toggle, undo/redo
- Save the current project in this browser's local storage
- Export the current drawing as SVG

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

The Vite `base` is configured for the existing repository name `-sk-archi-studio`.

## Important limitations
- This is an early drawing foundation, not a complete CAD application.
- Dimensions are currently canvas pixels, not real-world architectural units.
- SVG export is provided; PDF, DXF, 3D, 360-degree orbit and walkthrough are not implemented yet.
- Projects are saved only in the current browser on the current device.
