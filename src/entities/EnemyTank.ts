import { Scene, Vector3, Color3 } from '@babylonjs/core';
import { Tank, TankConfig } from './Tank';
import { ENEMY } from '../constants';
import { angleDelta, randomRange } from '../utils/math';

enum AIState {
  PATROL,
  ACQUIRE,
  ATTACK,
  EVADE,
}

/**
 * Enemy tank with simple AI:
 * - Patrols randomly
 * - Acquires player when in detection range
 * - Attacks (moves toward + fires) when facing player
 * - Evades briefly after being hit
 */
export class EnemyTank extends Tank {
  public scoreValue: number = ENEMY.SCORE_VALUE;
  public difficultyMultiplier: number = 1.0;

  private _state: AIState = AIState.PATROL;
  private _stateTimer: number = 0;
  private _fireCooldown: number = 0;
  private _patrolTarget: Vector3 = Vector3.Zero();
  private _evadeDir: number = 1;

  constructor(scene: Scene, position: Vector3, difficultyMultiplier: number = 1.0) {
    const config: TankConfig = {
      hullWidth: ENEMY.HULL_WIDTH,
      hullHeight: ENEMY.HULL_HEIGHT,
      hullDepth: ENEMY.HULL_DEPTH,
      turretWidth: ENEMY.TURRET_WIDTH,
      turretHeight: ENEMY.TURRET_HEIGHT,
      turretDepth: ENEMY.TURRET_DEPTH,
      barrelLength: ENEMY.BARREL_LENGTH,
      barrelRadius: ENEMY.BARREL_RADIUS,
      color: new Color3(0, 0.6, 0), // dimmer green
    };
    super(scene, config, position);
    this.difficultyMultiplier = difficultyMultiplier;
    this._pickNewPatrolTarget();
  }

  /** Main update — call each frame */
  public update(playerPos: Vector3, deltaSeconds: number): void {
    if (!this.isAlive) return;

    this._stateTimer -= deltaSeconds;
    this._fireCooldown -= deltaSeconds;

    const distToPlayer = Vector3.Distance(this.position, playerPos);

    switch (this._state) {
      case AIState.PATROL:
        this._patrol(deltaSeconds, distToPlayer);
        break;
      case AIState.ACQUIRE:
        this._acquire(playerPos, deltaSeconds, distToPlayer);
        break;
      case AIState.ATTACK:
        this._attack(playerPos, deltaSeconds, distToPlayer);
        break;
      case AIState.EVADE:
        this._evade(deltaSeconds, distToPlayer);
        break;
    }

    this.updateTransforms();
  }

  public takeHit(): boolean {
    this.health--;
    if (this.health <= 0) {
      this.isAlive = false;
      return true;
    }
    this._state = AIState.EVADE;
    this._evadeDir = Math.random() > 0.5 ? 1 : -1;
    this._stateTimer = 1.0;
    return false;
  }

  private _patrol(dt: number, distToPlayer: number): void {
    const dm = this.difficultyMultiplier;
    // Move toward patrol target
    const dir = this._patrolTarget.subtract(this.position);
    const dist = dir.length();
    if (dist < 2) {
      this._pickNewPatrolTarget();
    } else {
      const targetAngle = Math.atan2(dir.x, dir.z);
      const delta = angleDelta(this.hullRotation, targetAngle);
      this.hullRotation += Math.sign(delta) * ENEMY.ROTATION_SPEED * dm * dt;
      this.speed = ENEMY.SPEED * 0.5 * dm;
      const move = this.forward.scale(this.speed * dt);
      this.root.position.addInPlace(move);
    }

    // Detect player (slightly longer range with difficulty)
    if (distToPlayer < ENEMY.DETECTION_RANGE * (1 + (dm - 1) * 0.5)) {
      this._state = AIState.ACQUIRE;
      this._stateTimer = 2.0;
    }
  }

  private _acquire(playerPos: Vector3, dt: number, distToPlayer: number): void {
    const dm = this.difficultyMultiplier;
    // Turn turret toward player (faster with difficulty)
    const dirToPlayer = playerPos.subtract(this.position);
    const targetTurretAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z) - this.hullRotation;
    const delta = angleDelta(this.turretRotation, targetTurretAngle);
    this.turretRotation += Math.sign(delta) * ENEMY.ROTATION_SPEED * 1.5 * dm * dt;

    // If turret roughly facing player, switch to attack
    if (Math.abs(delta) < 0.3) {
      this._state = AIState.ATTACK;
    }

    if (distToPlayer > ENEMY.DETECTION_RANGE * 1.2 * dm) {
      this._state = AIState.PATROL;
      this._pickNewPatrolTarget();
    }
  }

  private _attack(playerPos: Vector3, dt: number, distToPlayer: number): void {
    const dm = this.difficultyMultiplier;
    // Move toward player
    const dirToPlayer = playerPos.subtract(this.position);
    const targetAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
    const delta = angleDelta(this.hullRotation, targetAngle);
    this.hullRotation += Math.sign(delta) * ENEMY.ROTATION_SPEED * dm * dt;

    // Turret tracks player (faster with difficulty)
    const targetTurretAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z) - this.hullRotation;
    const turretDelta = angleDelta(this.turretRotation, targetTurretAngle);
    this.turretRotation += Math.sign(turretDelta) * ENEMY.ROTATION_SPEED * 1.5 * dm * dt;

    this.speed = ENEMY.SPEED * dm;
    const move = this.forward.scale(this.speed * dt);
    this.root.position.addInPlace(move);

    // Fire when in range and turret aligned (shorter cooldown with difficulty)
    const fireRange = ENEMY.FIRE_RANGE * (1 + (dm - 1) * 0.3);
    if (distToPlayer < fireRange && Math.abs(turretDelta) < 0.4 && this._fireCooldown <= 0) {
      this._fireCooldown = (ENEMY.FIRE_COOLDOWN_MS / 1000) / dm;
      this._canFire = true;
    } else {
      this._canFire = false;
    }

    // Lose interest if player too far
    if (distToPlayer > ENEMY.DETECTION_RANGE * 1.5 * dm) {
      this._state = AIState.PATROL;
      this._pickNewPatrolTarget();
    }
  }

  private _evade(dt: number, _distToPlayer: number): void {
    if (this._stateTimer <= 0) {
      this._state = AIState.ACQUIRE;
      this._stateTimer = 2.0;
      return;
    }
    // Move perpendicular to player
    this.hullRotation += this._evadeDir * ENEMY.ROTATION_SPEED * dt;
    this.speed = ENEMY.SPEED * 0.8;
    const move = this.forward.scale(this.speed * dt);
    this.root.position.addInPlace(move);
  }

  private _canFire = false;
  public get wantsToFire(): boolean {
    if (this._canFire) {
      this._canFire = false;
      return true;
    }
    return false;
  }

  private _pickNewPatrolTarget(): void {
    this._patrolTarget = new Vector3(
      randomRange(-30, 30),
      0,
      randomRange(-30, 30)
    );
    this._stateTimer = randomRange(3, 8);
  }
}