# AR SDK

Lightweight marker-based AR for mobile browsers. Detects image targets and overlays 3D models.

## Tech Stack

- **OpenCV.js** - Feature detection & tracking
- **Three.js** - 3D rendering
- **Vanilla JS** - No frameworks

## Quick Start

```bash
cd mobile-ar
npx serve .
```

Open on mobile: `https://localhost:3000`

## How It Works

1. Point camera at target image (`assets/base-image.png`)
2. App detects the image using ORB features
3. 3D model appears on top of the target

## Project Structure

```
mobile-ar/
├── index.html      # Entry point
├── style.css       # Mobile UI
├── app.js          # Main controller
├── ar-engine.js    # OpenCV detection
├── renderer.js     # Three.js 3D
└── assets/
    ├── base-image.png
    └── shiba-3d-model.glb
```

## Customization

**Change target image:** Replace `assets/base-image.png`

**Change 3D model:** Replace `assets/shiba-3d-model.glb` and update path in `app.js`

**Tune detection:** Edit `ar-engine.js` config:

```javascript
this.config = {
  maxFeatures: 1000, // More = better detection, slower
  ratioThreshold: 0.8, // Lower = stricter matching
  minMatches: 10, // Minimum matches to detect
}
```

## Requirements

- HTTPS (required for camera)
- Modern mobile browser
- WebGL support

## License

MIT
