# 🪖 TankBattle — 1980 Arcade Clone

A faithful web-based clone of the classic **1980 Atari Battlezone** arcade game, built with **Babylon.js** and **TypeScript**.

![Battlezone](https://img.shields.io/badge/Babylon.js-7.x-brightgreen) ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue) ![Vite](https://img.shields.io/badge/Vite-5.x-purple)

---

## 🎯 Overview

Battlezone was Atari's groundbreaking 1980 arcade game — the first **first-person 3D** game ever created. It used a vector display (like a real-time oscilloscope) to render green wireframe graphics. This clone faithfully reproduces that aesthetic with modern web technology:

- **Green phosphor wireframe** rendering with CRT scanline and curvature effects
- **First-person tank combat** against AI enemies
- **Wave-based progression** with escalating difficulty
- **Procedural audio** — all sounds synthesized via Web Audio API (no audio files)
- **Authentic arcade feel** — periscope viewport, bowl-shaped terrain, vector-style mountains

You can read the full architecture document at [`.github/architecture.md`](.github/architecture.md).

---

## 📋 Prerequisites

- **Node.js** 18.x or later
- **npm** 9.x or later

---

## 🚀 Installation & Setup

```bash
# Clone the repository
git clone https://github.com/andrewwgordon/tank-battle.git
cd tank-battle

# Install dependencies
npm install

# Start the development server
npm run dev
```

The game will open automatically at **`http://localhost:3000`** in your default browser.

### Build for Production

```bash
npm run build
```

The output will be in the `dist/` directory. You can preview it with:

```bash
npm run preview
```

---

## 🎮 Gameplay Instructions

### Objective

Survive waves of enemy tanks. Destroy all enemies in each wave to advance. Score points for each kill. The game ends when you lose all your lives.

### Controls

| Key | Action |
|-----|--------|
| **W** / **↑** | Forward thrust |
| **S** / **↓** | Reverse thrust (60% speed) |
| **A** | Steer hull left |
| **D** | Steer hull right |
| **←** | Rotate turret left (independent of hull) |
| **→** | Rotate turret right (independent of hull) |
| **Space** | Fire cannon / Start game / Restart |

### HUD Elements

| Element | Description |
|---------|-------------|
| **SCORE** | Your current score (200 points per enemy destroyed) |
| **LIVES** | Remaining lives — you start with 3 |
| **WAVE** | Current wave number |
| **AMMO** | Remaining ammunition — regenerates over time |
| **Radar** | Bottom-right mini-map showing enemy positions (red dots) |

### Tips

- Your **turret rotates independently** from your hull — you can drive one direction and fire in another.
- Enemies spawn at the **edges of the playfield** — keep an eye on the radar.
- After taking a hit, you get **brief invincibility** (indicated by a brief pause before you can be hit again).
- Difficulty increases each wave — enemies get faster, more accurate, and more aggressive.

---

## 🏗️ Project Structure

```
src/
├── main.ts              # Entry point
├── Game.ts              # Core game orchestrator (loop, state, collision)
├── constants.ts         # All tuning values
├── rendering/
│   ├── WireframeMaterial.ts  # Custom green-phosphor shader
│   ├── SceneSetup.ts         # Scene, camera, glow layer setup
│   └── CRTEffect.ts          # CRT scanline + curvature post-process
├── entities/
│   ├── Tank.ts           # Base tank (hull + turretPivot + turret + barrel)
│   ├── PlayerTank.ts     # Player input handling
│   ├── EnemyTank.ts      # AI (PATROL/ACQUIRE/ATTACK/EVADE states)
│   ├── Projectile.ts     # Bullet entity
│   └── Explosion.ts      # Expanding wireframe octahedron
├── terrain/
│   └── Terrain.ts        # Grid lines + bowl edges + mountain silhouettes
├── ui/
│   ├── HUD.ts            # Score, lives, wave, ammo overlay
│   └── Radar.ts          # Canvas-based mini-map
├── audio/
│   └── SoundManager.ts   # Procedural sounds via Web Audio API
└── utils/
    └── math.ts           # clamp, lerp, angleDelta, randomRange, etc.
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **Babylon.js 7.x** | 3D rendering engine |
| **TypeScript** | Type-safe development |
| **Vite** | Fast dev server + bundler |
| **Web Audio API** | Procedural sound synthesis |

---

## 📄 License

MIT License — see [LICENSE](LICENSE).