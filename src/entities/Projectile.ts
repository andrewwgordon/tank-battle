import { Scene, Mesh, MeshBuilder, Vector3, Color3 } from '@babylonjs/core';
import { createPhosphorMaterial } from '../rendering/WireframeMaterial';
import { PROJECTILE } from '../constants';

export type ProjectileOwner = 'player' | 'enemy';

/**
 * A projectile (shell/bullet) moving in a straight line.
 * Composed of a small elongated wireframe box.
 */
export class Projectile {
  public mesh: Mesh;
  public velocity: Vector3;
  public lifetime: number;
  public owner: ProjectileOwner;
  public isDead: boolean = false;

  constructor(scene: Scene, origin: Vector3, direction: Vector3, owner: ProjectileOwner) {
    this.owner = owner;
    this.velocity = direction.normalize().scale(PROJECTILE.SPEED);
    this.lifetime = PROJECTILE.LIFETIME_SECONDS;

    // Small elongated shape
    this.mesh = MeshBuilder.CreateBox(
      `proj-${Date.now()}-${Math.random()}`,
      { width: PROJECTILE.RADIUS * 2, height: PROJECTILE.RADIUS * 2, depth: PROJECTILE.LENGTH },
      scene
    );
    this.mesh.position = origin.clone();
    this.mesh.lookAt(origin.add(this.velocity));

    const color = owner === 'player'
      ? new Color3(0, 1, 0.3)  // bright green-white for player
      : new Color3(0.8, 0.2, 0); // red-orange for enemy

    const mat = createPhosphorMaterial(scene, color, 1.5);
    this.mesh.material = mat;
  }

  /** Returns true if the projectile should be removed */
  public update(deltaSeconds: number): boolean {
    if (this.isDead) return true;

    this.lifetime -= deltaSeconds;
    if (this.lifetime <= 0) {
      this.isDead = true;
      return true;
    }

    this.mesh.position.addInPlace(this.velocity.scale(deltaSeconds));
    return false;
  }

  public get position(): Vector3 {
    return this.mesh.position;
  }

  public dispose(): void {
    this.mesh.dispose();
  }
}