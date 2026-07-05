# 🪖 Battlezone Clone — Architecture & Implementation Plan

## 1. Overview

A faithful Battlezone clone built with **Babylon.js** + **TypeScript**, bundled via **Vite**. The game features:

- **Green wireframe 3D graphics** mimicking the original Vector Display (phosphor CRT effect)
- **First-person tank view** inside a 3D terrain bowl
- **Player tank** controlled via keyboard (WASD + turret rotation with arrow keys)
- **Enemy AI tanks** (simple homing + shoot behavior)
- **Projectile combat** with impact explosions
- **Classic HUD**: score, lives, radar, fuel/ammo gauge
- **Sound**: procedural beeps/booms via Web Audio API

---

## 2. Project Structure

```
/workspaces/tank-battle/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.ts                 # Entry point — creates engine, starts game
│   ├── Game.ts                 # Main game orchestration class
│   ├── constants.ts            # Tuning constants (speeds, sizes, colors)
│   ├── rendering/
│   │   ├── WireframeMaterial.ts # Custom green-phosphor-like shaders
│   │   └── SceneSetup.ts       # Scene, camera, lighting, post-processing
│   ├── entities/
│   │   ├── Tank.ts             # Base tank class (player + enemy)
│   │   ├── PlayerTank.ts       # Player-specific input & logic
│   │   ├── EnemyTank.ts        # AI-driven enemy tank
│   │   ├── Projectile.ts       # Bullet/shell entity
│   │   └── Explosion.ts        # Wireframe explosion effect
│   ├── terrain/
│   │   └── Terrain.ts          # Wireframe terrain grid + mountains
│   ├── ui/
│   │   ├── HUD.ts              # Score, lives, radar (HTML overlay)
│   │   └── Radar.ts            # Mini-map radar component
│   ├── audio/
│   │   └── SoundManager.ts     # Procedural sound via Web Audio
│   └── utils/
│       └── math.ts             # Helper math functions
```

---

## 3. Architecture & Data Flow

```
 ┌─────────────┐     ┌───────────────────────────────────────────┐
 │   main.ts    │────>│                 Game.ts                  │
 │ (entrypoint) │     │  - owns Engine, Scene, game loop         │
 └─────────────┘     │  - manages state: playing / game-over     │
                     │  - spawns enemies on timer                │
                     │  - collision detection (bounding boxes)   │
                     │  - score, lives, difficulty ramp          │
                     └──────┬───────┬───────┬───────┬───────────┘
                            │       │       │       │
               ┌────────────┘       │       │       └──────────────┐
               ▼                    ▼       ▼                      ▼
     ┌─────────────────┐  ┌────────────┐  ┌────────┐  ┌──────────────────┐
     │  Wireframe.ts    │  │  Tank.ts   │  │HUD.ts  │  │  SoundManager.ts  │
     │ (green phosphor  │  │ PlayerTank │  │Radar   │  │ (Web Audio beeps) │
     │  shader + glow)  │  │ EnemyTank  │  │        │  │                   │
     └─────────────────┘  │ Projectile │  └────────┘  └──────────────────┘
                          │ Explosion  │
                          └────────────┘
```

**Game Loop (per frame):**
1. Read input → update player tank (position, rotation, turret)
2. Update enemy AI tanks (pathfind toward player, fire)
3. Update projectiles (move, check collisions with terrain/tanks)
4. Update explosion animations
5. Update camera to follow player
6. Update HUD + radar overlay
7. Render frame

---

## 4. Key Technical Decisions

### 4a. Wireframe Rendering

Babylon.js has a built-in `WireFrame` mode on materials, but for the authentic *green phosphor CRT* look we'll:

1. Create meshes with `MeshBuilder.CreateGround()` etc.
2. Apply a custom **ShaderMaterial** using a simple emissive green (#00FF00) fragment shader
3. Add a **post-process glow** (bloom-like) using Babylon's built-in post-process pipeline for that phosphor "bleed" effect
4. Render on a black background
5. Optionally add a CRT scanline post-process effect

### 4b. Terrain

- Flat ground plane divided into a grid with grid lines visible (wireframe)
- Distant mountain silhouettes made from extruded polygon meshes in wireframe mode
- A "bowl" horizon effect — the original game had terrain that curved up at the edges to create a bounded playfield

### 4c. Tank

- Composed of separate wireframe boxes/primitives: hull + turret + barrel
- The turret rotates independently from the hull (key distinction from other tank games)
- Player view is **first-person** from inside the tank (camera at turret position, looking along barrel)

### 4d. Enemy AI

- States: `PATROL` → `ACQUIRE` → `ATTACK` → `EVADE`
- Simple: enemy moves toward player's last known position, fires when facing the player
- Difficulty scales: more enemies spawn, faster fire rate

### 4e. Audio

- Use Web Audio API `OscillatorNode` for all sounds:
  - **Engine hum**: low-frequency sawtooth
  - **Cannon fire**: noise burst + low thump
  - **Explosion**: layered noise with envelope
  - **Hit/miss indicators**: simple beeps

### 4f. Controls

| Key | Action |
|-----|--------|
| W / ↑ | Forward thrust |
| S / ↓ | Reverse thrust |
| A / ← | Rotate hull left |
| D / → | Rotate hull right |
| ← / → | Rotate turret |
| Space | Fire cannon |
| M | Toggle music/sound |

---

## 5. Data Models

```typescript
interface TankState {
  position: Vector3;
  hullRotation: number;   // Y-axis rotation of hull
  turretRotation: number;  // Y-axis rotation of turret (relative to hull)
  speed: number;
  health: number;
  isAlive: boolean;
}

interface ProjectileState {
  position: Vector3;
  velocity: Vector3;
  lifetime: number;
  owner: 'player' | 'enemy';
}

interface GameState {
  phase: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  wave: number;
  enemiesAlive: number;
  enemiesRemaining: number;
}
```

---

## 6. Build & Run

- **Vite** dev server with hot reload
- TypeScript strict mode
- Babylon.js from npm (`@babylonjs/core`)

---

## 7. Implementation Order

| Step | What | Why first? |
|------|------|-----------|
| 1 | Scaffold Vite + TS + Babylon | Foundation |
| 2 | Scene setup (black bg, camera) | See something |
| 3 | Wireframe material + terrain grid | Core visual |
| 4 | Player tank (model + controls) | Playable |
| 5 | Projectiles + shooting | Combat |
| 6 | Enemy tanks + AI | Gameplay |
| 7 | Collision detection | Game rules |
| 8 | HUD + radar | Feedback |
| 9 | Explosions + effects | Polish |
| 10 | Sound | Atmosphere |
| 11 | Title screen + game-over flow | Meta-game |
