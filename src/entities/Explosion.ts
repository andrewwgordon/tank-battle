import { Scene, Mesh, MeshBuilder, Vector3, Color3, Scalar } from '@babylonjs/core';
import { createPhosphorMaterial } from '../rendering/WireframeMaterial';

/**
 * A wireframe explosion effect — expanding octahedron with color shift.
 * Self-disposes after animation completes.
 */
export class Explosion {
  public mesh: Mesh;
  public isDone: boolean = false;

  private elapsed: number = 0;
  private duration: number = 0.5; // seconds
  private startScale: number = 0.1;
  private endScale: number = 4;
  private material: ReturnType<typeof createPhosphorMaterial>;

  constructor(scene: Scene, position: Vector3, isPlayer: boolean = false) {
    // Use an octahedron for a cool star-like explosion
    this.mesh = MeshBuilder.CreatePolyhedron(
      `explosion-${Date.now()}-${Math.random()}`,
      { type: 1, size: 1 },
      scene
    );
    this.mesh.position = position.clone();
    this.mesh.scaling = new Vector3(this.startScale, this.startScale, this.startScale);

    const color = isPlayer
      ? new Color3(1, 0.4, 0)   // orange for player hit
      : new Color3(0, 1, 0);     // green for enemy destroyed

    this.material = createPhosphorMaterial(scene, color, 2.0);
    this.mesh.material = this.material;
  }

  /** Returns true when animation is complete */
  public update(deltaSeconds: number): boolean {
    if (this.isDone) return true;

    this.elapsed += deltaSeconds;
    const progress = Math.min(this.elapsed / this.duration, 1);

    // Expand
    const scale = Scalar.Lerp(this.startScale, this.endScale, progress);
    this.mesh.scaling = new Vector3(scale, scale, scale);

    // Fade out
    this.mesh.visibility = 1 - progress;

    if (progress >= 1) {
      this.isDone = true;
      this.dispose();
      return true;
    }
    return false;
  }

  private dispose(): void {
    this.mesh.dispose();
  }
}