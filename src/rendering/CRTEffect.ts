import { PostProcess, Effect, Scene, Vector2 } from '@babylonjs/core';

const crtShaderName = 'crtMonitor';

// Register the fragment shader
Effect.ShadersStore[`${crtShaderName}FragmentShader`] = `
  #ifdef GL_ES
  precision highp float;
  #endif

  varying vec2 vUV;
  uniform sampler2D textureSampler;

  uniform float scanlineIntensity;
  uniform float curvatureAmount;
  uniform float chromaShift;
  uniform float uTime;
  uniform vec2 pixelResolution;

  vec2 applyCurvature(vec2 uv, float amount) {
    vec2 centered = uv - 0.5;
    float dist = dot(centered, centered);
    return uv + centered * dist * amount;
  }

  void main() {
    vec2 uv = vUV;

    // Screen curvature (barrel distortion)
    vec2 curvedUV = applyCurvature(uv, curvatureAmount);

    // Clamp to edge — black outside the curved area
    if (curvedUV.x < 0.0 || curvedUV.x > 1.0 || curvedUV.y < 0.0 || curvedUV.y > 1.0) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }

    // Sample with chromatic aberration
    float r = texture2D(textureSampler, curvedUV + vec2(chromaShift, 0.0)).r;
    float g = texture2D(textureSampler, curvedUV).g;
    float b = texture2D(textureSampler, curvedUV - vec2(chromaShift, 0.0)).b;

    // Phosphor green dominance — boost green channel
    vec3 color = vec3(r * 0.3, g * 1.2, b * 0.2);

    // Scanlines
    float scanline = sin(curvedUV.y * pixelResolution.y * 3.14159) * 0.5 + 0.5;
    scanline = mix(1.0, scanline, scanlineIntensity);
    color *= scanline;

    // Subtle phosphor flicker
    float flicker = 0.98 + 0.02 * sin(uTime * 60.0 + curvedUV.y * 100.0);
    color *= flicker;

    // Vignette (darker at corners)
    vec2 vignetteCenter = curvedUV - 0.5;
    float vignette = 1.0 - dot(vignetteCenter, vignetteCenter) * 0.6;
    color *= vignette;

    // Phosphor persistence glow (subtle bloom via brightening)
    float brightness = dot(color, vec3(0.299, 0.587, 0.114));
    color += vec3(0.0, brightness * 0.15, 0.0);

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * CRT Monitor post-process effect simulating an arcade vector display.
 * Applies scanlines, screen curvature, chromatic aberration, and phosphor bloom.
 */
export class CRTEffect {
  public postProcess: PostProcess;
  private _elapsed: number = 0;

  constructor(scene: Scene) {
    this.postProcess = new PostProcess(
      'crtMonitor',
      crtShaderName,    // references Effect.ShadersStore
      [
        'scanlineIntensity',
        'curvatureAmount',
        'chromaShift',
        'uTime',
        'pixelResolution',
      ],
      [],
      1.0,
      scene.activeCamera!,
    );

    this.postProcess.onApply = (effect) => {
      this._elapsed += scene.getEngine().getDeltaTime() / 1000;

      effect.setFloat('scanlineIntensity', 0.15);
      effect.setFloat('curvatureAmount', 0.12);
      effect.setFloat('chromaShift', 0.003);
      effect.setFloat('uTime', this._elapsed);
      effect.setVector2('pixelResolution', new Vector2(
        scene.getEngine().getRenderWidth(),
        scene.getEngine().getRenderHeight()
      ));
    };
  }

  public dispose(): void {
    this.postProcess.dispose();
  }
}