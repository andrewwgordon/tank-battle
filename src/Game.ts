import {
  Engine, Scene, FreeCamera, Vector3,
} from '@babylonjs/core';
import { setupScene, createTankCamera, createCRTEffect } from './rendering/SceneSetup';
import { PlayerTank, InputState } from './entities/PlayerTank';
import { EnemyTank } from './entities/EnemyTank';
import { Projectile, ProjectileOwner } from './entities/Projectile';
import { Explosion } from './entities/Explosion';
import { Terrain } from './terrain/Terrain';
import { HUD } from './ui/HUD';
import { Radar } from './ui/Radar';
import { SoundManager } from './audio/SoundManager';
import { GAME, PLAYER, ENEMY, TERRAIN as TERRAIN_CONST } from './constants';
import { randomRange } from './utils/math';

/**
 * Core game orchestrator.
 * Owns the Babylon.js engine, scene, game loop, and all game entities.
 */
export class Game {
  private engine: Engine;
  private scene: Scene;
  private camera: FreeCamera;

  // Game systems
  private terrain: Terrain;
  private player: PlayerTank;
  private enemies: EnemyTank[] = [];
  private projectiles: Projectile[] = [];
  private explosions: Explosion[] = [];

  // UI
  private hud: HUD;
  private radar: Radar;
  private sound: SoundManager;

  // State
  private phase: 'title' | 'playing' | 'gameover' | 'waveIntro' = 'title';
  private wave: number = 1;
  private waveEnemiesSpawned: number = 0;
  private enemiesThisWave: number = 0;
  private spawnTimer: number = 0;
  private titleScreen: HTMLElement;
  private gameOverScreen: HTMLElement;
  private waveAnnounceEl: HTMLElement;
  private waveTextEl: HTMLElement;

  // Invincibility (game-time based instead of setTimeout)
  private invincibilityTimer: number = 0;

  // Engine hum
  private stopEngineHum: (() => void) | null = null;

  // Wave announcement timer
  private waveAnnounceTimer: number = 0;
  private waveAnnounceActive: boolean = false;

  // Input
  private input: InputState = {
    forward: false, reverse: false,
    hullLeft: false, hullRight: false,
    turretLeft: false, turretRight: false,
    fire: false,
  };
  private firePressed: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    this.scene = setupScene(this.engine);

    // Camera
    this.camera = createTankCamera(this.scene);
    this.scene.activeCamera = this.camera;

    // CRT post-process effect — auto-attaches to camera, GC safe
    createCRTEffect(this.scene);

    // Systems (initialized when game starts)
    this.terrain = new Terrain(this.scene);
    this.player = new PlayerTank(this.scene);
    this.hud = new HUD();
    this.radar = new Radar('radar-canvas');
    this.sound = new SoundManager();

    // UI refs
    this.titleScreen = document.getElementById('title-screen')!;
    this.gameOverScreen = document.getElementById('game-over')!;
    this.waveAnnounceEl = document.getElementById('wave-announce')!;
    this.waveTextEl = document.getElementById('wave-text')!;

    // Input setup
    this._setupInput();

    // Start game loop
    this.engine.runRenderLoop(() => this._gameLoop());
  }

  /** Start playing from title */
  public startGame(): void {
    this.phase = 'playing';
    this.wave = 1;
    this.player.score = 0;
    this.player.lives = PLAYER.LIVES_START;
    this.player.ammo = PLAYER.MAX_AMMO;
    this.player.isAlive = true;
    this.player.isInvincible = false;
    this.invincibilityTimer = 0;
    this.player.position = Vector3.Zero();
    this.player.hullRotation = 0;
    this.player.turretRotation = 0;
    this.enemies = [];
    this.projectiles = [];
    this.explosions = [];

    this.titleScreen.style.display = 'none';
    this.gameOverScreen.style.display = 'none';
    this.waveAnnounceEl.style.display = 'none';
    this.hud.show();

    // Start engine hum
    if (this.stopEngineHum) this.stopEngineHum();
    this.stopEngineHum = this.sound.startEngineHum();

    // Show initial wave announcement
    this._showWaveAnnouncement();
  }

  private _startWave(): void {
    this.enemiesThisWave = GAME.WAVE_ENEMIES_BASE + (this.wave - 1) * GAME.WAVE_ENEMIES_INCREMENT;
    this.waveEnemiesSpawned = 0;
    this.spawnTimer = 0;
    this.hud.updateWave(this.wave);
  }

  private _showWaveAnnouncement(): void {
    this.waveTextEl.textContent = `WAVE ${this.wave}`;
    this.waveAnnounceEl.style.display = 'flex';
    this.waveAnnounceActive = true;
    this.waveAnnounceTimer = GAME.WAVE_ANNOUNCE_DURATION_MS / 1000;
  }

  private _hideWaveAnnouncement(): void {
    this.waveAnnounceEl.style.display = 'none';
    this.waveAnnounceActive = false;
    this._startWave();
  }

  private _spawnEnemy(): void {
    // Spawn near the bowl edge (like original Battlezone)
    const half = TERRAIN_CONST.HALF_SIZE - 15;
    const angle = randomRange(0, Math.PI * 2);
    const pos = new Vector3(
      Math.cos(angle) * half,
      0,
      Math.sin(angle) * half
    );

    // Difficulty scales with wave number
    const difficultyMultiplier = 1 + (this.wave - 1) * GAME.DIFFICULTY_GRADIENT;

    const enemy = new EnemyTank(this.scene, pos, difficultyMultiplier);
    this.enemies.push(enemy);
    this.waveEnemiesSpawned++;
  }

  private _gameLoop(): void {
    if (this.phase !== 'playing') {
      this.scene.render();
      return;
    }

    const delta = this.engine.getDeltaTime() / 1000;
    const clampedDelta = Math.min(delta, 0.05);

    // --- Wave announcement phase ---
    if (this.waveAnnounceActive) {
      this.waveAnnounceTimer -= clampedDelta;
      if (this.waveAnnounceTimer <= 0) {
        this._hideWaveAnnouncement();
      }
      this.scene.render();
      return;
    }

    // --- Invincibility timer (game-time based) ---
    if (this.invincibilityTimer > 0) {
      this.invincibilityTimer -= clampedDelta;
      if (this.invincibilityTimer <= 0) {
        this.player.isInvincible = false;
      }
    }

    // --- Update player ---
    this.player.update(this.input, clampedDelta);
    this._clampToPlayfield(this.player);
    this._resolveMountainCollision(this.player, PLAYER.COLLISION_RADIUS);

    // Handle fire button (one-shot per press)
    if (this.input.fire && !this.firePressed) {
      this.firePressed = true;
      if (this.player.tryFire()) {
        this._fireProjectile('player');
      }
    }
    if (!this.input.fire) {
      this.firePressed = false;
    }

    // --- Spawn enemies ---
    this.spawnTimer -= clampedDelta;
    if (this.spawnTimer <= 0 && this.waveEnemiesSpawned < this.enemiesThisWave) {
      this._spawnEnemy();
      this.spawnTimer = GAME.WAVE_SPAWN_DELAY_MS / 1000;
    }

    // --- Update enemies ---
    for (const enemy of this.enemies) {
      if (!enemy.isAlive) continue;
      enemy.update(this.player.position, clampedDelta);
      this._clampToPlayfield(enemy);
      this._resolveMountainCollision(enemy, ENEMY.COLLISION_RADIUS);

      if (enemy.wantsToFire) {
        this._fireProjectile('enemy', enemy);
      }
    }

    // --- Resolve all tank-tank collisions (after all movement) ---
    // Player vs enemies
    for (const enemy of this.enemies) {
      if (!enemy.isAlive) continue;
      this._resolveTankTankCollision(
        this.player, PLAYER.COLLISION_RADIUS,
        enemy, ENEMY.COLLISION_RADIUS
      );
    }
    // Enemy vs enemy
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        if (!a.isAlive || !b.isAlive) continue;
        this._resolveTankTankCollision(
          a, ENEMY.COLLISION_RADIUS,
          b, ENEMY.COLLISION_RADIUS
        );
      }
    }

    // Remove dead enemies (and dispose their meshes)
    for (const enemy of this.enemies) {
      if (!enemy.isAlive) {
        enemy.dispose();
      }
    }
    this.enemies = this.enemies.filter(e => e.isAlive);

    // --- Update projectiles ---
    for (const proj of this.projectiles) {
      const dead = proj.update(clampedDelta);
      if (dead) continue;

      // Collision: projectiles vs terrain/mountains
      if (this._isOutOfPlayfield(proj.position)) {
        proj.isDead = true;
        continue;
      }

      // Collision: projectiles vs tanks
      if (proj.owner === 'player') {
        // Check vs enemies
        for (const enemy of this.enemies) {
          if (!enemy.isAlive) continue;
          if (Vector3.Distance(proj.position, enemy.position) < 2) {
            proj.isDead = true;
            if (enemy.takeHit()) {
              this.player.score += enemy.scoreValue;
              this.hud.updateScore(this.player.score);
              this.explosions.push(new Explosion(this.scene, enemy.position, false));
              this.sound.playEnemyDestroyed();
            }
            break;
          }
        }
      } else {
        // Check vs player
        if (this.player.isAlive && Vector3.Distance(proj.position, this.player.position) < 2) {
          proj.isDead = true;
          this.explosions.push(new Explosion(this.scene, this.player.position, true));
          this.sound.playHit();
          if (this.player.takeHit()) {
            // Player died — start respawn
            this._playerDied();
          } else {
            this.invincibilityTimer = PLAYER.INVINCIBLE_AFTER_HIT_MS / 1000;
            this.hud.updateLives(this.player.lives);
          }
        }
      }
    }

    // Clean up projectiles — MUST dispose
    for (const proj of this.projectiles) {
      if (proj.isDead) {
        proj.dispose();
      }
    }
    this.projectiles = this.projectiles.filter(p => !p.isDead);

    // --- Update explosions ---
    this.explosions = this.explosions.filter(e => !e.update(clampedDelta));

    // --- Update camera ---
    this.camera.position = this.player.getCameraPosition();
    this.camera.setTarget(this.player.getCameraTarget());

    // --- Update HUD ---
    this.hud.updateAll(this.player.score, this.player.lives, this.wave, this.player.ammo);

    // --- Update radar ---
    this.radar.update(
      this.player.position,
      this.player.hullRotation + this.player.turretRotation,
      this.enemies.filter(e => e.isAlive).map(e => e.position)
    );

    // --- Check wave completion ---
    const aliveEnemies = this.enemies.filter(e => e.isAlive).length;
    if (this.waveEnemiesSpawned >= this.enemiesThisWave && aliveEnemies === 0 && !this.waveAnnounceActive) {
      this.wave++;
      this._showWaveAnnouncement();
    }

    this.scene.render();
  }

  /** Clamp a tank's position to stay within the playfield bowl */
  private _clampToPlayfield(tank: { position: Vector3 }): void {
    const half = TERRAIN_CONST.HALF_SIZE - 5; // buffer from the absolute edge
    const pos = tank.position;
    pos.x = Math.max(-half, Math.min(half, pos.x));
    pos.z = Math.max(-half, Math.min(half, pos.z));
    tank.position = pos;
  }

  /** Check if a position is outside the playable area */
  private _isOutOfPlayfield(pos: Vector3): boolean {
    const half = TERRAIN_CONST.HALF_SIZE;
    return Math.abs(pos.x) > half || Math.abs(pos.z) > half;
  }

  /** Push a tank away from mountains if overlapping */
  private _resolveMountainCollision(tank: { position: Vector3 }, tankRadius: number): void {
    for (const collider of this.terrain.mountainColliders) {
      const dx = tank.position.x - collider.center.x;
      const dz = tank.position.z - collider.center.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      const minDist = tankRadius + collider.radius;
      if (dist < minDist && dist > 0.001) {
        const overlap = minDist - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        tank.position.x += nx * overlap;
        tank.position.z += nz * overlap;
      }
    }
  }

  /** Push two tanks apart if overlapping */
  private _resolveTankTankCollision(
    a: { position: Vector3 }, radiusA: number,
    b: { position: Vector3 }, radiusB: number
  ): void {
    const dx = b.position.x - a.position.x;
    const dz = b.position.z - a.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const minDist = radiusA + radiusB;
    if (dist < minDist && dist > 0.001) {
      const overlap = (minDist - dist) / 2;
      const nx = dx / dist;
      const nz = dz / dist;
      a.position.x -= nx * overlap;
      a.position.z -= nz * overlap;
      b.position.x += nx * overlap;
      b.position.z += nz * overlap;
    }
  }

  private _fireProjectile(owner: ProjectileOwner, enemy?: EnemyTank): void {
    let origin: Vector3;
    let direction: Vector3;

    if (owner === 'player') {
      origin = this.player.barrelTip;
      direction = this.player.turretForward;
    } else if (enemy) {
      origin = enemy.barrelTip;
      direction = enemy.turretForward;
    } else {
      return;
    }

    const proj = new Projectile(this.scene, origin, direction, owner);
    this.projectiles.push(proj);
    this.sound.playCannonFire();
  }

  private _playerDied(): void {
    if (this.player.lives > 0) {
      // Respawn at center with invincibility
      this.player.position = Vector3.Zero();
      this.player.hullRotation = 0;
      this.player.turretRotation = 0;
      this.player.isInvincible = true;
      this.invincibilityTimer = PLAYER.INVINCIBLE_AFTER_HIT_MS / 1000;
      this.hud.updateLives(this.player.lives);
    } else {
      this.phase = 'gameover';
      this.hud.hide();
      const finalScore = document.getElementById('final-score')!;
      finalScore.textContent = `SCORE: ${this.player.score}`;
      this.gameOverScreen.style.display = 'flex';

      // Stop engine hum
      if (this.stopEngineHum) {
        this.stopEngineHum();
        this.stopEngineHum = null;
      }
    }
  }

  private _setupInput(): void {
    const keyState: Record<string, boolean> = {};

    document.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      keyState[e.code] = true;

      // Title / Game over handling
      if (e.code === 'Space') {
        if (this.phase === 'title') {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.phase === 'gameover') {
          e.preventDefault();
          this.startGame();
          return;
        }
      }

      this._updateInput(keyState);
    });

    document.addEventListener('keyup', (e) => {
      keyState[e.code] = false;
      this._updateInput(keyState);
    });
  }

  private _updateInput(keyState: Record<string, boolean>): void {
    this.input = {
      forward: keyState['KeyW'] || keyState['ArrowUp'],
      reverse: keyState['KeyS'] || keyState['ArrowDown'],
      hullLeft: keyState['KeyA'],
      hullRight: keyState['KeyD'],
      turretLeft: keyState['ArrowLeft'],
      turretRight: keyState['ArrowRight'],
      fire: keyState['Space'],
    };
  }

  /** Clean up */
  public dispose(): void {
    this.engine.dispose();
    this.terrain.dispose();
  }
}