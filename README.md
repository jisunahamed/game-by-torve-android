# STREET MAYHEM

Lightweight 3D browser-based car driving & destruction game built with Three.js.

## Play
https://jisunahamed.github.io/game-by-torve-android/

## Controls
| Key | Action |
|-----|--------|
| W / ↑ | Accelerate |
| S / ↓ | Brake / Reverse |
| A / ← | Steer Left |
| D / → | Steer Right |
| Space | Handbrake / Drift |
| Shift | Nitro Boost |
| R | Reset Vehicle |
| C | Change Camera |
| Esc | Pause |

## Features
- 3D open urban environment (roads, buildings, trees, street lights, barriers)
- Custom lightweight vehicle physics (suspension, drift, momentum, nitro)
- 4-level procedural vehicle damage with part detachment
- Traffic AI with lane following and obstacle avoidance
- Impact effects: sparks, debris, glass, smoke, camera shake, slow-motion
- 3 camera modes (third-person, first-person, cinematic)
- Procedurally generated audio (engine, tire screech, impacts)
- Graphics quality settings (Low/Medium/High) + performance monitor
- 3 game modes: Free Drive, Traffic Chaos, Destruction Challenge
- Mobile touch controls

## Tech
Three.js + Vite. No game engine, no heavy physics library. ~570 KB total bundle.

## Dev
```bash
npm install
npm run dev      # http://localhost:8080
npm run build    # -> dist/
npm run preview
```

## Deploy
Vercel: `vercel.json` included (framework: vite, output: dist).
GitHub Pages: set Pages source to `main` branch, `/dist` folder.
