import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uVignette: { value: 0.24 },
    uGrain: { value: 0.012 },
    uImpact: { value: 0 },
    uImpactColor: { value: new THREE.Color(0x83dfff) }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVignette;
    uniform float uGrain;
    varying vec2 vUv;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    void main() {
      vec2 centered = (vUv - vec2(0.5)) * vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
      float vignette = 1.0 - smoothstep(0.22, 1.12, dot(centered, centered));
      vec2 radial = normalize(vUv - vec2(0.5) + vec2(0.00001));
      float split = uImpact * 0.0028;
      vec4 color = texture2D(tDiffuse, vUv);
      color.r = texture2D(tDiffuse, vUv + radial * split).r;
      color.b = texture2D(tDiffuse, vUv - radial * split).b;
      float grain = (hash(gl_FragCoord.xy + vec2(uTime * 37.0)) - 0.5) * uGrain;
      color.rgb *= mix(1.0 - uVignette, 1.0, vignette);
      color.rgb += vec3(grain) + uImpactColor * uImpact * 0.035;
      gl_FragColor = color;
    }
  `
};

export class CinematicRenderPipeline {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.time = 0;
    this.impactStrength = 0;
    this.disposed = false;

    const size = new THREE.Vector2();
    renderer.getSize(size);
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));

    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(size.x, size.y),
      0.78,
      0.62,
      0.78
    );
    this.composer.addPass(this.bloom);

    this.finish = new ShaderPass(FinishShader);
    this.composer.addPass(this.finish);

    this.smaa = new SMAAPass(size.x, size.y);
    this.composer.addPass(this.smaa);
    this.output = new OutputPass();
    this.composer.addPass(this.output);

    this.resize(size.x, size.y, renderer.getPixelRatio());
  }

  resize(width, height, pixelRatio = this.renderer.getPixelRatio()) {
    if (this.disposed) return;
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.finish.uniforms.uResolution.value.set(width * pixelRatio, height * pixelRatio);
    this.bloom.resolution.set(width * pixelRatio, height * pixelRatio);
    this.smaa.setSize(width * pixelRatio, height * pixelRatio);
  }

  impact(strength = 0.5, color = 0x83dfff) {
    if (this.disposed) return;
    this.impactStrength = Math.max(this.impactStrength, THREE.MathUtils.clamp(strength, 0, 1));
    this.finish.uniforms.uImpactColor.value.setHex(color);
  }

  render(dt = 0) {
    if (this.disposed) return;
    const delta = Math.min(dt, 0.05);
    this.time += delta;
    this.impactStrength *= Math.exp(-delta * 9.5);
    this.finish.uniforms.uTime.value = this.time;
    this.finish.uniforms.uImpact.value = this.impactStrength;
    this.composer.render(dt);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.composer.dispose();
    this.bloom.dispose();
    this.finish.dispose?.();
    this.smaa.dispose();
    this.output.dispose?.();
  }
}
