import { Scene, Camera, FreeCamera, Vector3, Color4, GlowLayer, AbstractMesh, Engine } from '@babylonjs/core';
import { CAMERA as CAM } from '../constants';
import { CRTEffect } from './CRTEffect';

/**
 * Sets up the Babylon.js scene for the Battlezone green-phosphor look.
 * - Pure black background
 * - No ambient/hemispheric light (wireframe is self-illuminated)
 * - FreeCamera at first-person tank position
 * - GlowLayer for phosphor bleed effect
 * - CRT post-process for scanlines, curvature, and chromatic aberration
 */
export function setupScene(engine: Engine): Scene {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 1);

  // Glow layer for phosphor bleed effect
  const glow = new GlowLayer('phosphorGlow', scene, {
    mainTextureSamples: 2,
    blurKernelSize: 32,
  });
  glow.intensity = 0.6;
  glow.referenceMeshToUseItsOwnMaterial = (_mesh: AbstractMesh) => false;

  return scene;
}

/**
 * Attaches the CRT post-process effect to the scene's active camera.
 * Must be called after the camera is set as active.
 */
export function createCRTEffect(scene: Scene): CRTEffect {
  return new CRTEffect(scene);
}

/**
 * Creates the first-person camera mounted on the player tank.
 * Initially placed at origin, updated each frame to follow the tank.
 */
export function createTankCamera(scene: Scene): FreeCamera {
  const camera = new FreeCamera('tankCamera', new Vector3(0, CAM.HEIGHT_OFFSET, 0), scene);
  camera.fov = CAM.FOV;
  camera.minZ = CAM.NEAR_PLANE;
  camera.maxZ = CAM.FAR_PLANE;
  camera.mode = Camera.PERSPECTIVE_CAMERA;
  camera.inputs.clear(); // Remove default FreeCamera inputs — we control it manually
  return camera;
}