import {
  Scene,
  Mesh,
  MeshBuilder,
  Vector3,
  Matrix,
  Color3,
} from '@babylonjs/core';
import { createPhosphorMaterial } from '../rendering/WireframeMaterial';

export interface TankConfig {
  hullWidth: number;
  hullHeight: number;
  hullDepth: number;
  turretWidth: number;
  turretHeight: number;
  turretDepth: number;
  barrelLength: number;
  barrelRadius: number;
  color?: Color3;
}

/**
 * Base tank composed of wireframe box primitives (hull + turret + barrel).
 * Hierarchy: root (position) -> hull + turretPivot -> turret + barrel
 * hullRotation rotates the hull; turretRotation rotates turretPivot independently.
 */
export class Tank {
  public root: Mesh;        // position pivot for whole tank
  public hull: Mesh;
  public turretPivot: Mesh; // rotates turret+barrel independently of hull
  public turret: Mesh;
  public barrel: Mesh;

  public hullRotation = 0;
  public turretRotation = 0;
  public speed = 0;
  public health = 1;
  public isAlive = true;

  protected scene: Scene;
  protected config: TankConfig;

  constructor(scene: Scene, config: TankConfig, position: Vector3 = Vector3.Zero()) {
    this.scene = scene;
    this.config = config;

    // Root pivot — controls world position and hull rotation
    this.root = new Mesh(`tank-root-${Date.now()}`, scene);
    this.root.position = position;

    // Hull — child of root, rotates with hullRotation
    this.hull = MeshBuilder.CreateBox(
      `hull-${Date.now()}`,
      { width: config.hullWidth, height: config.hullHeight, depth: config.hullDepth },
      scene
    );
    this.hull.position.y = config.hullHeight / 2;
    this.hull.parent = this.root;

    // Turret pivot — child of root, rotates with turretRotation independently
    this.turretPivot = new Mesh(`turretPivot-${Date.now()}`, scene);
    this.turretPivot.position.y = config.hullHeight + config.turretHeight / 2;
    this.turretPivot.parent = this.root;

    // Turret — child of turretPivot
    this.turret = MeshBuilder.CreateBox(
      `turret-${Date.now()}`,
      { width: config.turretWidth, height: config.turretHeight, depth: config.turretDepth },
      scene
    );
    this.turret.position.z = 0;
    this.turret.parent = this.turretPivot;

    // Barrel — child of turretPivot, extends forward
    this.barrel = MeshBuilder.CreateCylinder(
      `barrel-${Date.now()}`,
      { height: config.barrelLength, diameter: config.barrelRadius * 2 },
      scene
    );
    this.barrel.rotation.x = Math.PI / 2; // lay flat along Z
    this.barrel.position.z = config.barrelLength / 2;
    this.barrel.parent = this.turretPivot;

    // Apply green wireframe material
    const color = config.color || new Color3(0, 1, 0);
    const mat = createPhosphorMaterial(this.scene, color);
    this.hull.material = mat;
    this.turret.material = mat;
    this.barrel.material = mat;
  }

  /** Call each frame to apply rotations */
  public updateTransforms(): void {
    this.root.rotation.y = this.hullRotation;
    this.turretPivot.rotation.y = this.turretRotation;
  }

  public get position(): Vector3 {
    return this.root.position;
  }

  public set position(v: Vector3) {
    this.root.position = v;
  }

  /** World-space forward direction of the hull */
  public get forward(): Vector3 {
    const m = Matrix.RotationY(this.hullRotation);
    return Vector3.TransformNormal(new Vector3(0, 0, 1), m);
  }

  /** World-space forward direction of the turret */
  public get turretForward(): Vector3 {
    const m = Matrix.RotationY(this.hullRotation + this.turretRotation);
    return Vector3.TransformNormal(new Vector3(0, 0, 1), m);
  }

  /** The tip of the barrel in world space (for projectile spawn) */
  public get barrelTip(): Vector3 {
    const dir = this.turretForward;
    const barrelEnd = dir.scale(this.config.barrelLength);
    return this.position.add(new Vector3(0, this.config.hullHeight + this.config.turretHeight / 2, 0)).add(barrelEnd);
  }

  public dispose(): void {
    this.root.dispose();
  }
}