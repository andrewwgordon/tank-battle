import { Vector3 } from '@babylonjs/core';
import { TERRAIN } from '../constants';

/**
 * Simple 2D radar mini-map rendered on an HTML canvas.
 * Shows player position (center dot), enemy positions (dots),
 * and terrain boundaries.
 */
export class Radar {
  private ctx: CanvasRenderingContext2D;
  private size: number;
  private scale: number;
  private enemies: Vector3[] = [];
  private playerPos: Vector3 = Vector3.Zero();
  private playerRotation: number = 0;

  constructor(canvasId: string) {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) throw new Error('Radar canvas not found');
    this.ctx = canvas.getContext('2d')!;
    this.size = canvas.width;
    this.scale = this.size / TERRAIN.SIZE;
  }

  public update(playerPos: Vector3, playerRotation: number, enemies: Vector3[]): void {
    this.playerPos = playerPos;
    this.playerRotation = playerRotation;
    this.enemies = enemies;
    this._draw();
  }

  private _draw(): void {
    const ctx = this.ctx;
    const s = this.size;
    const half = s / 2;

    // Clear
    ctx.fillStyle = '#000a';
    ctx.fillRect(0, 0, s, s);

    // Border
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 1;
    ctx.shadowColor = '#00ff00';
    ctx.shadowBlur = 4;
    ctx.strokeRect(0, 0, s, s);
    ctx.shadowBlur = 0;

    // Draw enemies
    for (const ePos of this.enemies) {
      const dx = (ePos.x - this.playerPos.x) * this.scale;
      const dz = (ePos.z - this.playerPos.z) * this.scale;
      // Clamp to radar bounds
      const ex = Math.max(2, Math.min(s - 2, half + dx));
      const ez = Math.max(2, Math.min(s - 2, half + dz));
      ctx.fillStyle = '#ff3300';
      ctx.shadowColor = '#ff3300';
      ctx.shadowBlur = 4;
      ctx.fillRect(ex - 2, ez - 2, 4, 4);
      ctx.shadowBlur = 0;
    }

    // Draw player (center dot with direction indicator)
    ctx.fillStyle = '#00ff00';
    ctx.shadowColor = '#00ff00';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(half, half, 3, 0, Math.PI * 2);
    ctx.fill();

    // Direction line
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.lineTo(
      half + Math.sin(-this.playerRotation) * 12,
      half + Math.cos(-this.playerRotation) * 12
    );
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}