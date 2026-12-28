# JS Animation + 3D
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> Reuse the project’s package manager and lockfile. These examples identify candidate dependencies. Only install or generate files within the authorized scope, after checking compatible versions and scripts.

> Animation libraries and 3D / WebGL stack. **Context:** `ui-project` + `3d-or-animation`.

## Master TOC

- [Animation libraries](#animation-libraries)
- [Animated icon catalogues / micro-interactions](#animated-icon-catalogues--micro-interactions)
- [3D / WebGL](#3d--webgl)
- [MediaPipe (specialized)](#mediapipe-specialized)
- [HTML → video pipelines](#html--video-pipelines)
- [React Native motion](#react-native-motion)
- [Decision tree](#decision-tree)

## Animation libraries

| Lib | When to use | Install |
|---|---|---|
| `motion` | Component animation where the library supports your framework version | `npm i motion` |
| `gsap` | Timeline-based, scroll-driven, complex sequencing. Best for advanced motion (vs. component-level animations) | `npm i gsap` |
| `animejs` (`anime.js`) | Lightweight JS animation engine for CSS, SVG, page elements and JavaScript objects. Use for vanilla-JS or framework-agnostic motion | `npm i animejs` |
| `lottie-react` | Render After Effects → Bodymovin JSON animations | `npm i lottie-react` |
| `tailwindcss-animate` | Animation utilities aligned with Tailwind (used in shadcn-ui template) | `npm i tailwindcss-animate` |
| `math-curve-loaders` | Rose-curve / Lissajous / cardioid loading spinners — HTML+CSS+JS, no deps. Use when a default spinner feels generic | Browse [GitHub](https://github.com/Paidax01/math-curve-loaders) / [demo](https://paidax01.github.io/math-curve-loaders/), check the license and review any code before reuse |

For an existing `framer-motion` project, check its version and migration guidance before switching packages.

For related skills, see the [source guide](cc-marketplaces-and-skill-bundles.md). Check what the active host exposes.

## Animated icon catalogues / micro-interactions

For icons that *move* (not just static), use these catalogues instead of building animations from scratch.

| Lib / Resource | When to use | Install / how |
|---|---|---|
| **itshover** | React and Motion icons | Review the component and license at [itshover.com/icons](https://itshover.com/icons). |
| **useanimations** | Catalogue of Lottie / SVG micro-interactions (e.g., menu icon morphs, like-button bounce) — free + paid tiers | Browse [useanimations.com](https://useanimations.com/) per-asset download |

Both pair well with `motion` or `gsap` for the surrounding animation context.

## 3D / WebGL

| Lib | When to use | Install |
|---|---|---|
| `three` | Three.js — WebGL workhorse. Use directly or via React wrapper | `npm i three` |
| `@react-three/fiber` | React renderer for Three.js (R3F) | `npm i three @react-three/fiber` |
| `@react-three/drei` | Helpers + abstractions for R3F (cameras, controls, loaders) | `npm i @react-three/drei` |
| `@types/three` | Types for Three.js in TypeScript projects | `npm i -D @types/three` |

**Decision**: use R3F unless you have a non-React stack. Plain `three.js` for Vue / Svelte / vanilla.

## MediaPipe (specialized)

For real-time hand / face / pose tracking. **Context:** `optional` (specialized to interactive / camera-based UIs).

| Lib | Install |
|---|---|
| `@mediapipe/hands` | `npm i @mediapipe/hands` |
| `@mediapipe/camera_utils` | `npm i @mediapipe/camera_utils` |
| `@mediapipe/control_utils` | `npm i @mediapipe/control_utils` |
| `@mediapipe/drawing_utils` | `npm i @mediapipe/drawing_utils` |

Review camera permissions and the handling of any image data before testing a capture workflow.

## HTML → video pipelines

For programmatic video generation from HTML / CSS / web tech:

| Tool | When to use | Install |
|---|---|---|
| **HyperFrames** | "Write HTML, render video" — HTML to video pipeline designed for AI agents. Use when an LLM needs to generate animated marketing / explainer videos | Review the initializer and output directory before creating files. |
| **Remotion** (via skill bundle) | Generate video from React components | Check the project’s React dependencies and licensing terms. |

## React Native motion

For React Native projects (out of scope of web `motion` / `gsap`):

| Lib | Purpose | Install |
|---|---|---|
| `react-native` `Animated` | Declarative animation API bundled with React Native | Ships with `react-native` |
| `react-native-reanimated` | Worklet-based animation that runs on the UI thread for smoother gestures | `npm i react-native-reanimated` (+ platform setup per [docs](https://docs.swmansion.com/react-native-reanimated/)) |

## Decision tree

```
Need motion?
├─ Component-level (entry/exit, hover, gestures)
│   └─ motion (formerly framer-motion)
├─ Timeline-based / scroll-driven / complex sequencing
│   └─ gsap (+ ScrollTrigger plugin)
├─ Pre-designed in After Effects?
│   └─ lottie-react (render the AE JSON)
└─ Lightweight Tailwind utilities?
    └─ tailwindcss-animate

Need 3D?
├─ React stack
│   └─ @react-three/fiber + @react-three/drei
└─ Other framework or vanilla
    └─ three (direct)

Need real-time hand/face tracking?
└─ @mediapipe/*
```
