// Custom shader material for the authentic green-phosphor CRT wireframe look
import { ShaderMaterial, Effect, Scene, Color3, Material } from '@babylonjs/core';

// Custom shader code for green phosphor wireframe
const vertexShader = `
precision highp float;

// Attributes
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;

// Uniforms
uniform mat4 worldViewProjection;
uniform mat4 world;

// Varyings
varying vec3 vPosition;
varying vec3 vNormal;

void main() {
  vec4 worldPos = world * vec4(position, 1.0);
  vPosition = worldPos.xyz;
  vNormal = normalize(mat3(world) * normal);
  gl_Position = worldViewProjection * vec4(position, 1.0);
}
`;

const fragmentShader = `
precision highp float;

uniform vec3 uColor;
uniform float uGlowIntensity;
uniform float uTime;

varying vec3 vPosition;
varying vec3 vNormal;

void main() {
  // Constant green glow — no lighting, pure emissive phosphor look
  float flicker = 0.97 + 0.03 * sin(uTime * 2.0 + gl_FragCoord.x * 0.1 + gl_FragCoord.y * 0.1);
  vec3 color = uColor * flicker;

  // Subtle edge glow (phosphor bleed)
  float glow = uGlowIntensity * 0.3;
  gl_FragColor = vec4(color + color * glow, 1.0);
}
`;

const phosphorShaderName = 'phosphorWireframe';

// Register shader if not already
if (!Effect.ShadersStore[`${phosphorShaderName}VertexShader`]) {
  Effect.ShadersStore[`${phosphorShaderName}VertexShader`] = vertexShader;
}
if (!Effect.ShadersStore[`${phosphorShaderName}PixelShader`]) {
  Effect.ShadersStore[`${phosphorShaderName}PixelShader`] = fragmentShader;
}

/**
 * Creates a custom ShaderMaterial that renders in green phosphor style.
 * The material draws with emissive green, no lighting, like a CRT vector display.
 */
export function createPhosphorMaterial(
  scene: Scene,
  color: Color3 = new Color3(0, 1, 0),
  glowIntensity: number = 1.0
): ShaderMaterial {
  const material = new ShaderMaterial(
    'phosphorWireframe',
    scene,
    phosphorShaderName,
    {
      attributes: ['position', 'normal', 'uv'],
      uniforms: ['world', 'worldViewProjection', 'uColor', 'uGlowIntensity', 'uTime'],
    }
  );

  material.setColor3('uColor', color);
  material.setFloat('uGlowIntensity', glowIntensity);
  material.fillMode = Material.WireFrameFillMode;
  material.backFaceCulling = false;

  // Track time for flicker effect
  let elapsed = 0;
  scene.onBeforeRenderObservable.add(() => {
    elapsed += scene.getEngine().getDeltaTime() / 1000;
    material.setFloat('uTime', elapsed);
  });

  return material;
}