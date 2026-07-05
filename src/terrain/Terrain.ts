import {
  Scene, MeshBuilder, Vector3, Color3,
  LinesMesh,
} from '@babylonjs/core';
import { TERRAIN } from '../constants';
import { randomRange } from '../utils/math';

/**
 * Wireframe terrain grid + mountains for the Battlezone playfield.
 * Flat grid with bowl-curved edges, plus mountain silhouettes.
 * Mountains use only edge lines (no filled faces) for authentic vector look.
 */
export class Terrain {
  public groundGrid: LinesMesh[] = [];
  public mountains: LinesMesh[] = [];
  public mountainColliders: { center: Vector3; radius: number }[] = [];
  private scene: Scene;

  constructor(scene: Scene) {
    this.scene = scene;
    this._buildGrid();
    this._buildMountains();
  }

  private _buildGrid(): void {
    const half = TERRAIN.SIZE / 2;
    const step = TERRAIN.SIZE / TERRAIN.GRID_DIVISIONS;
    const dimGreen = new Color3(0, 0.5, 0);

    for (let i = 0; i <= TERRAIN.GRID_DIVISIONS; i++) {
      const x = -half + i * step;

      // Line along Z
      const ptsZ: Vector3[] = [];
      for (let j = 0; j <= TERRAIN.GRID_DIVISIONS; j++) {
        const z = -half + j * step;
        ptsZ.push(new Vector3(x, this._bowlHeight(x, z), z));
      }
      const lineZ = MeshBuilder.CreateLines(`gz-${i}`, { points: ptsZ }, this.scene);
      lineZ.color = dimGreen;
      this.groundGrid.push(lineZ);

      // Line along X
      const ptsX: Vector3[] = [];
      for (let j = 0; j <= TERRAIN.GRID_DIVISIONS; j++) {
        const x2 = -half + j * step;
        const z2 = -half + i * step;
        ptsX.push(new Vector3(x2, this._bowlHeight(x2, z2), z2));
      }
      const lineX = MeshBuilder.CreateLines(`gx-${i}`, { points: ptsX }, this.scene);
      lineX.color = dimGreen;
      this.groundGrid.push(lineX);
    }
  }

  private _bowlHeight(x: number, z: number): number {
    const half = TERRAIN.SIZE / 2;
    const edge = 20;
    let h = 0;
    if (Math.abs(x) > half - edge) {
      h += Math.pow((Math.abs(x) - (half - edge)) / edge, 2) * TERRAIN.BOWL_HEIGHT;
    }
    if (Math.abs(z) > half - edge) {
      h += Math.pow((Math.abs(z) - (half - edge)) / edge, 2) * TERRAIN.BOWL_HEIGHT;
    }
    return h;
  }

  private _buildMountains(): void {
    const half = TERRAIN.SIZE / 2 - 10;

    for (let i = 0; i < TERRAIN.MOUNTAIN_COUNT; i++) {
      const angle = (i / TERRAIN.MOUNTAIN_COUNT) * Math.PI * 2 + randomRange(-0.3, 0.3);
      const radius = half - randomRange(0, 15);
      const cx = Math.cos(angle) * radius;
      const cz = Math.sin(angle) * radius;
      const height = randomRange(TERRAIN.MOUNTAIN_MIN_HEIGHT, TERRAIN.MOUNTAIN_MAX_HEIGHT);
      const baseW = randomRange(TERRAIN.MOUNTAIN_BASE_WIDTH, TERRAIN.MOUNTAIN_BASE_WIDTH * 2);

      this.mountains.push(this._createMountainLineMesh(cx, cz, height, baseW, 7 + Math.floor(randomRange(0, 4))));
      this.mountainColliders.push({ center: new Vector3(cx, 0, cz), radius: baseW / 2 + 1 });

      for (let j = 0; j < 2; j++) {
        const fx = cx + randomRange(-8, 8);
        const fz = cz + randomRange(-8, 8);
        const fw = baseW * randomRange(0.4, 0.7);
        this.mountains.push(this._createMountainLineMesh(
          fx, fz,
          height * randomRange(0.2, 0.5),
          fw, 5
        ));
        this.mountainColliders.push({ center: new Vector3(fx, 0, fz), radius: fw / 2 + 0.5 });
      }
    }
  }

  /**
   * Build a mountain as pure line segments (no filled faces).
   * This matches the original vector display aesthetic — only silhouette edges.
   */
  private _createMountainLineMesh(cx: number, cz: number, height: number, baseW: number, sides: number): LinesMesh {
    const points: Vector3[] = [];

    // Apex
    const apex = new Vector3(cx, height, cz);

    // Base ring
    const base: Vector3[] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const r = baseW / 2;
      base.push(new Vector3(
        cx + Math.cos(a) * r,
        this._bowlHeight(cx + Math.cos(a) * r, cz + Math.sin(a) * r),
        cz + Math.sin(a) * r
      ));
    }

    // Edges from apex to each base vertex
    for (let i = 0; i < sides; i++) {
      points.push(apex, base[i]);
    }

    // Base ring edges
    for (let i = 0; i < sides; i++) {
      points.push(base[i], base[(i + 1) % sides]);
    }

    const mesh = MeshBuilder.CreateLineSystem(
      `m-${cx.toFixed(0)}-${cz.toFixed(0)}`,
      { lines: this._chunkPoints(points) },
      this.scene
    );
    mesh.color = new Color3(0, 0.55, 0);
    mesh.alpha = 0.8;
    return mesh;
  }

  /** Split array of points into pairs for LineSystem */
  private _chunkPoints(pts: Vector3[]): Vector3[][] {
    const chunks: Vector3[][] = [];
    for (let i = 0; i < pts.length; i += 2) {
      if (i + 1 < pts.length) {
        chunks.push([pts[i], pts[i + 1]]);
      }
    }
    return chunks;
  }

  public dispose(): void {
    this.groundGrid.forEach(l => l.dispose());
    this.mountains.forEach(m => m.dispose());
  }
}