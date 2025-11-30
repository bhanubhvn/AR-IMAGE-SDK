# AR SDK - Technical Architecture & Build Guide

A lightweight, marker-based Augmented Reality SDK built with vanilla JavaScript, OpenCV.js, and Three.js. Optimized for mobile browsers.

---

## Technology Stack

| Component       | Technology              | Version | Purpose                                 |
| --------------- | ----------------------- | ------- | --------------------------------------- |
| **CV Engine**   | OpenCV.js (WebAssembly) | 4.10.0  | Feature detection, matching, homography |
| **3D Renderer** | Three.js                | r128    | WebGL rendering, GLTF model loading     |
| **Camera**      | WebRTC getUserMedia     | -       | Live video stream from device camera    |
| **Language**    | Vanilla JavaScript ES6+ | -       | No framework dependencies               |
| **Styling**     | CSS3                    | -       | Mobile-first responsive layout          |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              MOBILE AR APP                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐                  │
│   │   index.html │───▶│   app.js     │───▶│  AREngine    │                  │
│   │   (Entry)    │    │ (Controller) │    │  (OpenCV)    │                  │
│   └──────────────┘    └──────┬───────┘    └──────────────┘                  │
│                              │                                               │
│                              ▼                                               │
│                       ┌──────────────┐                                       │
│                       │  Renderer    │                                       │
│                       │  (Three.js)  │                                       │
│                       └──────────────┘                                       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           INITIALIZATION FLOW                                │
└─────────────────────────────────────────────────────────────────────────────┘

   OpenCV.js Loaded
         │
         ▼
   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
   │ Init Engine │────▶│ Load Target │────▶│ Start Camera│────▶│ Init 3D     │
   │ (ORB+BFM)   │     │ (Extract    │     │ (getUserMedia)    │ (Three.js)  │
   │             │     │  Features)  │     │             │     │             │
   └─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                                                                      │
                                                                      ▼
                                                              ┌─────────────┐
                                                              │ Start Loop  │
                                                              │ (tracking)  │
                                                              └─────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                           FRAME PROCESSING LOOP                              │
└─────────────────────────────────────────────────────────────────────────────┘

   requestAnimationFrame
         │
         ▼
   ┌─────────────┐
   │ Draw Video  │◀────────────────────────────────────────┐
   │ (Cover Mode)│                                         │
   └──────┬──────┘                                         │
          │                                                │
          ▼                                                │
   ┌─────────────┐                                         │
   │ Downscale   │  320 x (320 * aspectRatio) pixels       │
   │ Frame       │                                         │
   └──────┬──────┘                                         │
          │                                                │
          ▼                                                │
   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐ │
   │ Grayscale + │────▶│ ORB Detect  │────▶│ KNN Match   │ │
   │ Equalize    │     │ (1000 feat) │     │ (k=2)       │ │
   └─────────────┘     └─────────────┘     └──────┬──────┘ │
                                                  │        │
                                                  ▼        │
                                           ┌─────────────┐ │
                                           │ Ratio Test  │ │
                                           │ (0.8)       │ │
                                           └──────┬──────┘ │
                                                  │        │
                              ┌────────────┬──────┴────────┤
                              │            │               │
                              ▼            ▼               │
                       matches < 10   matches >= 10        │
                              │            │               │
                              ▼            ▼               │
                       ┌──────────┐  ┌─────────────┐       │
                       │ No Match │  │ Compute     │       │
                       │ (hide 3D)│  │ Homography  │       │
                       └────┬─────┘  │ (RANSAC)    │       │
                            │        └──────┬──────┘       │
                            │               │              │
                            │               ▼              │
                            │        ┌─────────────┐       │
                            │        │ Validate H  │       │
                            │        │ (det check) │       │
                            │        └──────┬──────┘       │
                            │               │              │
                            │     ┌─────────┴─────────┐    │
                            │     │                   │    │
                            │     ▼                   ▼    │
                            │  Invalid            Valid    │
                            │     │                   │    │
                            │     │                   ▼    │
                            │     │         ┌─────────────┐│
                            │     │         │ Get Corners ││
                            │     │         │ (transform) ││
                            │     │         └──────┬──────┘│
                            │     │                │       │
                            │     │                ▼       │
                            │     │         ┌─────────────┐│
                            │     │         │ Scale to    ││
                            │     │         │ Display     ││
                            │     │         └──────┬──────┘│
                            │     │                │       │
                            │     │                ▼       │
                            │     │         ┌─────────────┐│
                            │     │         │ Smooth      ││
                            │     │         │ Corners     ││
                            │     │         │ (Dynamic    ││
                            │     │         │  EMA)       ││
                            │     │         └──────┬──────┘│
                            │     │                │       │
                            │     │                ▼       │
                            │     │         ┌─────────────┐│
                            │     │         │ Update 3D   ││
                            │     │         │ Model Pose  ││
                            │     │         └──────┬──────┘│
                            │     │                │       │
                            └─────┴────────────────┴───────┘
                                           │
                                           ▼
                                    ┌─────────────┐
                                    │ Render 3D   │
                                    │ Scene       │
                                    └─────────────┘
```

---

## Configuration Parameters

### AREngine (`ar-engine.js`)

| Parameter              | Value | Description                                  |
| ---------------------- | ----- | -------------------------------------------- |
| `maxFeatures`          | 1000  | Maximum ORB keypoints to detect              |
| `ratioThreshold`       | 0.8   | Lowe's ratio test threshold                  |
| `minMatches`           | 10    | Minimum good matches to attempt homography   |
| `minInliers`           | 8     | Minimum RANSAC inliers for valid homography  |
| `ransacThreshold`      | 3.0   | RANSAC reprojection error threshold (pixels) |
| `singleMatchThreshold` | 35    | Max distance for accepting single matches    |

### Homography Validation

| Check       | Condition             | Purpose                           |
| ----------- | --------------------- | --------------------------------- |
| Determinant | `0.1 < det < 10`      | Reject flipped/collapsed matrices |
| Scale       | `0.1 < sqrt(det) < 5` | Reject extreme scale changes      |

### App Controller (`app.js`)

| Parameter      | Value | Description                                  |
| -------------- | ----- | -------------------------------------------- |
| `processWidth` | 320   | Width of downscaled processing frame         |
| `lostTimeout`  | 200ms | Time before hiding model after losing target |

### Dynamic Corner Smoothing

| Distance (px) | Smoothing Factor | Behavior                   |
| ------------- | ---------------- | -------------------------- |
| `> 20`        | 0.8              | Fast response (low smooth) |
| `> 5`         | 0.4              | Moderate smoothing         |
| `> 1`         | 0.2              | High smoothing             |
| `<= 1`        | 0.1              | Maximum stability          |

### 3D Renderer (`renderer.js`)

| Parameter          | Value         | Description                            |
| ------------------ | ------------- | -------------------------------------- |
| Camera FOV         | 45°           | Perspective camera field of view       |
| Camera Near        | 0.1           | Near clipping plane                    |
| Camera Far         | 1000          | Far clipping plane                     |
| Camera Z           | 5             | Camera distance from origin            |
| Model Distance     | 3             | Z-distance of model from camera        |
| Model Scale Factor | 0.8           | Scale multiplier for detected box size |
| Ambient Light      | 0.6 intensity | Base scene illumination                |
| Directional Light  | 0.8 intensity | Main light (5, 10, 7)                  |
| Fill Light         | 0.4 intensity | Secondary light (-5, -5, 5)            |

---

## Coordinate System Transformations

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         COORDINATE SPACES                                    │
└─────────────────────────────────────────────────────────────────────────────┘

   VIDEO FRAME                    PROCESSING                    DISPLAY CANVAS
   (1280 x 720)                   (320 x 180)                   (Container Size)
   ┌───────────┐                  ┌───────────┐                 ┌───────────┐
   │           │   Cover Crop     │           │    Scale Up     │           │
   │  Source   │ ───────────────▶ │ Downscaled│ ──────────────▶ │  Display  │
   │           │   + Downscale    │           │    Corners      │           │
   └───────────┘                  └───────────┘                 └───────────┘
        │                              │                              │
        │                              │                              │
        ▼                              ▼                              ▼
   Native pixels               Processing pixels              Screen pixels
   (sx, sy, sw, sh)            (0 to 320)                    (0 to width)


   SCREEN → NDC → WORLD CONVERSION
   ─────────────────────────────────

   Screen (pixels)     NDC (-1 to 1)          World (units)
   ┌─────────────┐     ┌─────────────┐        ┌─────────────┐
   │ (0,0)       │     │ (-1, 1)     │        │ Calculated  │
   │      •──────│────▶│      •──────│───────▶│ from FOV    │
   │   (cx, cy)  │     │  (ndcX,ndcY)│        │ and distance│
   │      (w,h)  │     │      (1,-1) │        │             │
   └─────────────┘     └─────────────┘        └─────────────┘

   ndcX = (centerX / canvasWidth) * 2 - 1
   ndcY = -((centerY / canvasHeight) * 2 - 1)

   visibleHeight = 2 * distance * tan(FOV / 2)
   visibleWidth = visibleHeight * aspectRatio

   worldX = ndcX * (visibleWidth / 2)
   worldY = ndcY * (visibleHeight / 2)
   worldZ = -distance
```

---

## Directory Structure

```
mobile-ar/
├── index.html          # Entry point - minimal mobile HTML
├── style.css           # Mobile-first responsive styles
├── app.js              # Main controller (init, loop, state)
├── ar-engine.js        # OpenCV processing (ORB, matching, homography)
├── renderer.js         # Three.js 3D rendering
└── assets/
    ├── base-image.png  # Target marker image
    └── shiba-3d-model.glb  # 3D model (GLTF/GLB format)
```

### File Responsibilities

| File           | Lines | Responsibility                                   |
| -------------- | ----- | ------------------------------------------------ |
| `index.html`   | ~55   | DOM structure, script loading, OpenCV init       |
| `style.css`    | ~170  | Full-screen layout, status UI, animations        |
| `app.js`       | ~320  | Orchestration, camera, loop, smoothing, state    |
| `ar-engine.js` | ~240  | ORB detection, BFMatcher, homography, validation |
| `renderer.js`  | ~150  | Three.js scene, model loading, pose updates      |

---

## Algorithm Details

### ORB Feature Detection

```
Input: Grayscale Image
         │
         ▼
┌─────────────────┐
│ FAST Keypoint   │  Detect corners using FAST-9
│ Detection       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Harris Corner   │  Filter by corner response
│ Score Filter    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Orientation     │  Compute intensity centroid
│ Assignment      │  for rotation invariance
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ rBRIEF          │  Compute rotated binary
│ Descriptor      │  descriptor (256 bits)
└────────┬────────┘
         │
         ▼
Output: Keypoints + Descriptors
```

### Feature Matching Pipeline

```
Target Descriptors          Frame Descriptors
       │                           │
       └───────────┬───────────────┘
                   │
                   ▼
          ┌───────────────┐
          │ BFMatcher     │  Brute-force with
          │ NORM_HAMMING  │  Hamming distance
          └───────┬───────┘
                  │
                  ▼
          ┌───────────────┐
          │ KNN Match     │  k=2 nearest neighbors
          │ (k=2)         │  for each target feature
          └───────┬───────┘
                  │
                  ▼
          ┌───────────────┐
          │ Ratio Test    │  d1 < 0.8 * d2
          │ (Lowe's)      │  eliminates ambiguous
          └───────┬───────┘
                  │
                  ▼
            Good Matches
```

### RANSAC Homography

```
Good Matches (≥10)
         │
         ▼
┌─────────────────┐
│ Extract Point   │  srcPoints (target)
│ Correspondences │  dstPoints (frame)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ cv.findHomography│
│ RANSAC          │  threshold = 3.0 px
│                 │  iterations = auto
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Count Inliers   │  Points fitting the model
│ (≥8 required)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Validate Matrix │  Check determinant
│ 0.1 < det < 10  │  Check scale bounds
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Perspective     │  Transform target corners
│ Transform       │  to frame coordinates
└─────────────────┘
```

---

## UI States

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              UI STATE MACHINE                                │
└─────────────────────────────────────────────────────────────────────────────┘

                    ┌──────────────┐
                    │   LOADING    │
                    │  (spinner)   │
                    └──────┬───────┘
                           │
                           │ All resources loaded
                           ▼
     ┌─────────────────────────────────────────┐
     │                                         │
     │              ┌──────────────┐           │
     │     ┌───────▶│  SEARCHING   │◀──────┐   │
     │     │        │ (gray border)│       │   │
     │     │        │ (pulsing dot)│       │   │
     │     │        └──────┬───────┘       │   │
     │     │               │               │   │
     │     │ Lost (200ms)  │ Target Found  │   │
     │     │               ▼               │   │
     │     │        ┌──────────────┐       │   │
     │     └────────│   TRACKING   │───────┘   │
     │              │(green border)│           │
     │              │ "TARGET      │           │
     │              │  LOCKED"     │           │
     │              └──────────────┘           │
     │                                         │
     └─────────────────────────────────────────┘
```
