import { Scene, Vector3, Color3 } from '@babylonjs/core';
import { Tank, TankConfig } from './Tank';
import { PLAYER } from '../constants';

export interface InputState {
  forward: boolean;
  reverse: boolean;
  hullLeft: boolean;
  hullRight: boolean;
  turretLeft: boolean;
  turretRight: boolean;
  fire: boolean;
}

/**
 * Player tank with keyboard input handling.
 * Camera follows the turret position and orientation.
 */
export class PlayerTank extends Tank {
  public ammo: number = PLAYER.MAX_AMMO;
  public lives: number = PLAYER.LIVES_START;
  public score: number = 0;
  public isInvincible: boolean = false;

  private _fireCooldownTimer: number = 0;
  private _reloadTimer: number = 0;

  constructor(scene: Scene, position: Vector3 = Vector3.Zero()) {
    const config: TankConfig = {
      hullWidth: PLAYER.HULL_WIDTH,
      hullHeight: PLAYER.HULL_HEIGHT,
      hullDepth: PLAYER.HULL_DEPTH,
      turretWidth: PLAYER.TURRET_WIDTH,
      turretHeight: PLAYER.TURRET_HEIGHT,
      turretDepth: PLAYER.TURRET_DEPTH,
      barrelLength: PLAYER.BARREL_LENGTH,
      barrelRadius: PLAYER.BARREL_RADIUS,
      color: new Color3(0, 1, 0),
    };
    super(scene, config, position);
  }

  /** Main update — call each frame */
  public update(input: InputState, deltaSeconds: number): void {
    if (!this.isAlive) return;

    // Rotate hull
    if (input.hullLeft) this.hullRotation += PLAYER.ROTATION_SPEED * deltaSeconds;
    if (input.hullRight) this.hullRotation -= PLAYER.ROTATION_SPEED * deltaSeconds;

    // Rotate turret (independent of hull)
    if (input.turretLeft) this.turretRotation += PLAYER.TURRET_ROTATION_SPEED * deltaSeconds;
    if (input.turretRight) this.turretRotation -= PLAYER.TURRET_ROTATION_SPEED * deltaSeconds;

    // Move forward/backward
    if (input.forward) this.speed = PLAYER.SPEED;
    else if (input.reverse) this.speed = -PLAYER.SPEED * 0.6;
    else this.speed = 0;

    // Apply movement
    if (this.speed !== 0) {
      const move = this.forward.scale(this.speed * deltaSeconds);
      this.root.position.addInPlace(move);
    }

    // Apply transforms
    this.updateTransforms();

    // Cooldowns
    if (this._fireCooldownTimer > 0) this._fireCooldownTimer -= deltaSeconds * 1000;
    if (this._reloadTimer > 0) {
      this._reloadTimer -= deltaSeconds * 1000;
      if (this._reloadTimer <= 0) {
        this.ammo = Math.min(this.ammo + 1, PLAYER.MAX_AMMO);
      }
    }
  }

  /** Attempt to fire. Returns true if shot fired. */
  public tryFire(): boolean {
    if (this._fireCooldownTimer > 0) return false;
    if (this.ammo <= 0) return false;
    this._fireCooldownTimer = PLAYER.FIRE_COOLDOWN_MS;
    this.ammo--;
    if (this.ammo < PLAYER.MAX_AMMO && this._reloadTimer <= 0) {
      this._reloadTimer = PLAYER.RELOAD_TIME_MS;
    }
    return true;
  }

  /** Call when hit by enemy projectile */
  public takeHit(): boolean {
    if (this.isInvincible) return false;
    this.lives--;
    if (this.lives <= 0) {
      this.isAlive = false;
      return true;
    }
    this.isInvincible = true;
    setTimeout(() => { this.isInvincible = false; }, PLAYER.INVINCIBLE_AFTER_HIT_MS);
    return false;
  }

  /** Get camera position (at turret height) */
  public getCameraPosition(): Vector3 {
    return this.position.add(new Vector3(0, PLAYER.HULL_HEIGHT + PLAYER.TURRET_HEIGHT + 0.8, 0));
  }

  /** Get camera target (look direction) */
  public getCameraTarget(): Vector3 {
    return this.getCameraPosition().add(this.turretForward.scale(10));
  }
}