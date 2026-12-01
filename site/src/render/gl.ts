import { Geometry, Mesh, Program, Renderer as OGLRenderer, Texture } from 'ogl';
import { info, loader } from '../engine/assets';
import { env } from '../engine/env';
import type { Layer, Vec2 } from '../engine/types';
import { hexToRgb, type Renderer } from './types';

const vertex = /* glsl */ `
attribute vec2 position;
uniform vec4 uRect;
uniform vec2 uRes;
varying vec2 vPx;
void main() {
  vec2 px = uRect.xy + position * uRect.zw;
  vPx = px;
  vec2 c = px / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

// One program draws every layer: images (graded), solids, vignette.
const fragment = /* glsl */ `
precision highp float;
varying vec2 vPx;
uniform sampler2D tMap;
uniform vec2 uRes;
uniform vec4 uRect;
uniform vec4 uUV;
uniform float uMode;      // 0 image, 1 solid, 2 vignette
uniform vec3 uColor;      // solid colour / placeholder (manifest avg)
uniform float uHasTex;
uniform float uOpacity;
uniform float uScreen;
uniform float uClip;      // 0 none, 1 circle, 2 triangle, 3 rect
uniform vec3 uCircle;
uniform vec2 uT0;
uniform vec2 uT1;
uniform vec2 uT2;
uniform vec4 uClipRect;
uniform vec4 uFeather;    // left right top bottom
uniform float uFeatherRB;
uniform vec2 uLevels;     // black, white (0..1)
uniform float uBlue;
uniform float uSat;
uniform float uGlobal;
uniform float uLift;
uniform float uRadial;
uniform vec2 uRadialC;
uniform float uLens;

vec2 toUV(vec2 px) {
  vec2 l = (px - uRect.xy) / uRect.zw;
  return clamp(uUV.xy + l * uUV.zw, vec2(0.0005), vec2(0.9995));
}
vec3 tex(vec2 px) { return texture2D(tMap, toUV(px)).rgb; }

float edgeD(vec2 a, vec2 b, vec2 p) {
  vec2 e = b - a;
  vec2 n = normalize(vec2(-e.y, e.x));
  return dot(p - a, n);
}

vec3 grade(vec3 c) {
  c = clamp((c - uLevels.x) / max(uLevels.y - uLevels.x, 0.01), 0.0, 1.0);
  c.b = clamp(c.b + uBlue * 4.0 * c.b * (1.0 - c.b), 0.0, 1.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  if (uGlobal > 0.5) {
    float mx = max(c.r, max(c.g, c.b));
    float mn = min(c.r, min(c.g, c.b));
    float s = (mx - mn) / (mx + 1e-4);
    // fire / embers: saturated, bright, warm (r > g > b) — keeps full saturation
    float fire = smoothstep(0.35, 0.65, s) * smoothstep(0.3, 0.7, mx)
               * smoothstep(0.08, 0.3, c.r - c.b) * smoothstep(-0.02, 0.06, c.g - c.b + 0.02);
    l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, mix(0.9, 1.06, fire));
    // split tone: blue-grey shadows, amber highlights
    c += vec3(-0.012, -0.002, 0.016) * (1.0 - l) * (1.0 - l) * (1.0 - fire);
    c += vec3(0.018, 0.008, -0.014) * l * l;
    c = clamp(c, 0.0, 1.0);
    // lifted, filmic blacks (#161616) and a soft shoulder
    if (uScreen < 0.5) c = uLift + c * (0.975 - uLift);
  }
  return c;
}

void main() {
  vec2 px = vPx;
  float a = uOpacity;
  if (uClip > 0.5 && uClip < 1.5) {
    float d = length(px - uCircle.xy);
    a *= clamp(uCircle.z - d + 0.5, 0.0, 1.0);
  } else if (uClip > 1.5 && uClip < 2.5) {
    float d = min(min(edgeD(uT0, uT1, px), edgeD(uT1, uT2, px)), edgeD(uT2, uT0, px));
    a *= clamp(d + 0.5, 0.0, 1.0);
  } else if (uClip > 2.5) {
    vec2 q = min(px - uClipRect.xy, uClipRect.xy + uClipRect.zw - px);
    a *= clamp(min(q.x, q.y) + 0.5, 0.0, 1.0);
  }
  if (uMode > 1.5) {
    vec2 q = px / uRes - 0.5;
    q.x *= uRes.x / uRes.y;
    float v = smoothstep(0.42, 1.15, length(q) * 1.3);
    gl_FragColor = vec4(0.0, 0.0, 0.0, v * a);
    return;
  }
  vec3 c;
  vec2 l = (px - uRect.xy) / uRect.zw;
  float fr = mix(uFeather.y, max(uFeather.y, uFeatherRB), smoothstep(0.7, 1.0, l.y));
  if (uFeather.x > 0.0) a *= smoothstep(0.0, uFeather.x, l.x);
  if (fr > 0.0) a *= smoothstep(0.0, fr, 1.0 - l.x);
  if (uFeather.z > 0.0) a *= smoothstep(0.0, uFeather.z, l.y);
  if (uFeather.w > 0.0) a *= smoothstep(0.0, uFeather.w, 1.0 - l.y);
  if (a < 0.002) discard;
  if (uMode > 0.5) {
    c = uColor;
  } else {
    if (uHasTex < 0.5) {
      c = uColor;
    } else {
      vec2 sp = px;
      vec2 ca = vec2(0.0);
      if (uLens > 0.0 && uClip > 0.5 && uClip < 1.5) {
        vec2 dv = px - uCircle.xy;
        float r = clamp(length(dv) / max(uCircle.z, 1.0), 0.0, 1.0);
        // gentle barrel: magnify the centre, compress the rim
        sp = uCircle.xy + dv * (1.0 - uLens * 0.07 * (1.0 - r * r));
        // chromatic aberration growing toward the rim (~0.3px + a touch)
        ca = (length(dv) > 0.5 ? normalize(dv) : vec2(0.0)) * uLens * (0.3 + 1.2 * r * r * r);
      }
      if (uRadial > 0.001) {
        vec2 cc = uRadialC;
        vec2 base = cc + (sp - cc) * (1.0 - 0.12 * uRadial);
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 14; i++) {
          float f = float(i) / 13.0;
          acc += tex(cc + (base - cc) * (1.0 - uRadial * 0.26 * f));
        }
        c = acc / 14.0;
        c *= 1.0 + 0.22 * uRadial;
      } else if (ca.x != 0.0 || ca.y != 0.0) {
        c = vec3(tex(sp + ca).r, tex(sp).g, tex(sp - ca).b);
      } else {
        c = tex(sp);
      }
    }
    c = grade(c);
  }
  gl_FragColor = vec4(c * a, a);
}`;

const CHAR = hexToRgb('#121110');
const LIFT = 22 / 255;

export class GLRenderer implements Renderer {
  kind = 'webgl' as const;
  el: HTMLCanvasElement;
  private r: OGLRenderer;
  private gl: OGLRenderer['gl'];
  private program: Program;
  private mesh: Mesh;
  private tex = new Map<string, Texture>();
  private blank: Texture;
  private w = 1;
  private h = 1;
  lost = false;
  onLost: (() => void) | null = null;

  constructor() {
    this.r = new OGLRenderer({ dpr: env.dpr, alpha: false, antialias: false, premultipliedAlpha: true, depth: false, powerPreference: 'high-performance' });
    this.gl = this.r.gl;
    this.el = this.gl.canvas as HTMLCanvasElement;
    this.el.className = 'stage-canvas';
    this.el.setAttribute('aria-hidden', 'true');
    const gl = this.gl;
    gl.clearColor(CHAR[0], CHAR[1], CHAR[2], 1);
    const geometry = new Geometry(gl, { position: { size: 2, data: new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]) } });
    this.blank = new Texture(gl, { image: new Uint8Array([0, 0, 0, 255]), width: 1, height: 1, generateMipmaps: false });
    this.program = new Program(gl, {
      vertex,
      fragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      cullFace: false as unknown as number,
      uniforms: {
        tMap: { value: this.blank },
        uRes: { value: [1, 1] },
        uRect: { value: [0, 0, 1, 1] },
        uUV: { value: [0, 0, 1, 1] },
        uMode: { value: 0 },
        uColor: { value: [0, 0, 0] },
        uHasTex: { value: 0 },
        uOpacity: { value: 1 },
        uScreen: { value: 0 },
        uClip: { value: 0 },
        uCircle: { value: [0, 0, 0] },
        uT0: { value: [0, 0] },
        uT1: { value: [0, 0] },
        uT2: { value: [0, 0] },
        uClipRect: { value: [0, 0, 0, 0] },
        uFeather: { value: [0, 0, 0, 0] },
        uFeatherRB: { value: 0 },
        uLevels: { value: [0, 1] },
        uBlue: { value: 0 },
        uSat: { value: 1 },
        uGlobal: { value: 1 },
        uLift: { value: LIFT },
        uRadial: { value: 0 },
        uRadialC: { value: [0, 0] },
        uLens: { value: 0 },
      },
    });
    this.mesh = new Mesh(gl, { geometry, program: this.program });
    this.mesh.frustumCulled = false;
    loader.onLoad((id, img, up) => this.upload(id, img, up));
    this.el.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.onLost?.();
    });
  }

  private upload(id: string, img: HTMLImageElement, upgraded = false) {
    if (this.lost) return;
    const have = this.tex.get(id);
    if (have) {
      if (upgraded) {
        have.image = img;
        have.needsUpdate = true;
        have.update();
      }
      return;
    }
    const gl = this.gl;
    const t = new Texture(gl, {
      image: img,
      generateMipmaps: false,
      flipY: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE,
    });
    t.update(); // upload now, not on first draw
    this.tex.set(id, t);
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.r.dpr = env.dpr;
    this.r.setSize(w, h);
  }

  render(layers: Layer[]) {
    if (this.lost) return;
    const gl = this.gl;
    this.r.setViewport(this.w * this.r.dpr, this.h * this.r.dpr);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const u = this.program.uniforms;
    u.uRes.value = [this.w, this.h];
    for (const l of layers) {
      if (l.opacity <= 0.001) continue;
      u.uRect.value = [l.rect.x, l.rect.y, l.rect.w, l.rect.h];
      u.uOpacity.value = l.opacity;
      u.uMode.value = l.kind === 'image' ? 0 : l.kind === 'solid' ? 1 : 2;
      u.uScreen.value = l.blend === 'screen' ? 1 : 0;
      if (l.blend === 'screen') this.program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      else this.program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // clip
      const c = l.clip;
      if (!c) u.uClip.value = 0;
      else if (c.kind === 'circle') {
        u.uClip.value = 1;
        u.uCircle.value = [c.cx, c.cy, c.r];
      } else if (c.kind === 'tri') {
        u.uClip.value = 2;
        const [p0, p1, p2] = orient(c.pts);
        u.uT0.value = p0;
        u.uT1.value = p1;
        u.uT2.value = p2;
      } else {
        u.uClip.value = 3;
        u.uClipRect.value = [c.rect.x, c.rect.y, c.rect.w, c.rect.h];
      }
      if (l.kind === 'image' && l.asset) {
        const t = this.tex.get(l.asset);
        const a = info(l.asset);
        u.uHasTex.value = t ? 1 : 0;
        u.tMap.value = t ?? this.blank;
        u.uColor.value = hexToRgb(a.avg);
        const uv = l.uv ?? { x: 0, y: 0, w: 1, h: 1 };
        u.uUV.value = [uv.x, uv.y, uv.w, uv.h];
        const g = l.grade;
        u.uLevels.value = [(g?.black ?? 0) / 255, (g?.white ?? 255) / 255];
        u.uBlue.value = (g?.blue ?? 0) / 255;
        u.uSat.value = g?.sat ?? 1;
        u.uGlobal.value = g?.global === false ? 0 : 1;
        u.uFeather.value = l.feather ?? [0, 0, 0, 0];
        u.uFeatherRB.value = l.featherBottomR ?? 0;
        u.uRadial.value = env.reduced ? 0 : l.radial ?? 0;
        u.uRadialC.value = l.radialC ?? [this.w / 2, this.h / 2];
        u.uLens.value = env.reduced ? 0 : l.lens ?? 0;
      } else {
        u.uHasTex.value = 0;
        u.tMap.value = this.blank;
        u.uColor.value = hexToRgb(l.color ?? '#000000');
        u.uGlobal.value = 0;
        u.uLevels.value = [0, 1];
        u.uBlue.value = 0;
        u.uSat.value = 1;
        u.uFeather.value = l.feather ?? [0, 0, 0, 0];
        u.uFeatherRB.value = 0;
        u.uRadial.value = 0;
        u.uLens.value = 0;
      }
      this.mesh.draw();
    }
  }

  destroy() {
    this.el.remove();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

/** Order triangle points so the interior has positive edge distance in y-down px. */
function orient(p: [Vec2, Vec2, Vec2]): [Vec2, Vec2, Vec2] {
  const [a, b, c] = p;
  const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return cross > 0 ? [a, b, c] : [a, c, b];
}
