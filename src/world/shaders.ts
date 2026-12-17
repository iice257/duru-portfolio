const PLACE = /* glsl */ `
attribute float aSeed, aLift;
uniform float uAsm, uCol, uPush, uStackS;
uniform vec3 uStack;
varying float vK;
vec3 place(vec3 local, float bend) {
  float a = clamp(uAsm * 1.8 - aSeed * .8, 0., 1.);
  a = 1. - pow(1. - a, 3.);
  vec3 l = local;
  l.z += dot(local.xy, local.xy) * bend;
  mat4 m = modelMatrix * instanceMatrix;
  vec3 c = (m * vec4(0., 0., 0., 1.)).xyz;
  vec3 rel = mat3(m) * l;
  float tw = (1. - a) * (aSeed - .5) * 2.4;
  c *= mix(3.2, 1., a) * (1. - aLift * .085) * uPush;
  c.y += tw * 3.;
  float k = clamp(uCol * 1.45 - aSeed * .45, 0., 1.);
  k = k * k * (3. - 2. * k);
  vK = k;
  float r = (aSeed - .5) * 3.2 * (1. - k) + (aSeed - .5) * .5;
  vec3 f = vec3(mat2(cos(r), sin(r), -sin(r), cos(r)) * local.xy, local.z) * uStackS;
  f.z += aSeed * .12;
  vec3 arc = vec3(cos(aSeed * 40.), sin(aSeed * 40.), -.35) * sin(k * 3.1416) * 3.4;
  return mix(c + rel, uStack + f, k) + arc * step(.0001, k);
}`

const LAMP = /* glsl */ `
uniform vec2 uLamp;
uniform float uAspect, uLampR, uDim, uLit;
varying vec4 vClip;
float lampAt() {
  vec2 n = vClip.xy / vClip.w - uLamp;
  n.x *= max(uAspect, .8);
  return 1. - smoothstep(.05, uLampR, length(n));
}`

export const TILE_VERT = /* glsl */ `
attribute float aCell, aVis;
${PLACE}
varying vec2 vP;
varying float vCell, vVis, vLift;
varying vec4 vClip;
void main() {
  vP = position.xy; vCell = aCell; vVis = aVis; vLift = aLift;
  vClip = projectionMatrix * viewMatrix * vec4(place(position, .05), 1.);
  gl_Position = vClip;
}`

export const TILE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uGrid, uSize;
uniform float uTime;
varying vec2 vP;
varying float vCell, vVis, vLift, vK;
${LAMP}
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  float fw = fwidth(vP.x) * 1.2;
  float outer = box(vP, uSize * .5, .1);
  float a = 1. - smoothstep(-fw, fw, outer);
  if (a * vVis < .01) discard;
  vec2 half_ = uSize * .5 - .2;
  float inner = box(vP, half_, .05);
  vec2 uv = (vP / half_) * .5 + .5;
  uv.y = 1. - uv.y;
  uv = clamp(uv, .004, .996);
  vec2 cell = vec2(mod(vCell, uGrid.x), floor(vCell / uGrid.x));
  vec3 img = texture2D(uAtlas, (cell + uv) / uGrid).rgb;
  float lamp = max(lampAt(), vLift * .9);
  // pressed steel frame, lit from the lamp side
  float bev = smoothstep(.0, .05, -outer) * (1. - smoothstep(.0, .03, -inner));
  float edge = 1. - smoothstep(0., .035, -outer);
  float brush = .5 + .5 * sin(vP.y * 190. + sin(vP.x * 9.) * .6);
  vec3 steel = vec3(.085, .085, .09) + .018 * brush + edge * vec3(.26, .25, .24);
  float g = dot(img, vec3(.3, .59, .11));
  vec3 lit = mix(mix(vec3(g), img, .3 + .7 * lamp) * (.13 + .95 * lamp), img, max(uLit, 0.));
  vec3 fr = steel * (.35 + 1.5 * lamp);
  float m = smoothstep(-.01, .01, inner);
  vec3 col = mix(lit, fr, m);
  // the groove between picture and frame
  col *= 1. - .6 * (1. - smoothstep(0., .035, abs(inner)));
  col += vec3(1., .62, .25) * .035 * lamp;
  col *= mix(1., .13, uDim);
  float fade = 1. - smoothstep(.8, 1., vK);
  gl_FragColor = vec4(col, a * vVis * fade);
}`

export const BOLT_VERT = /* glsl */ `
attribute vec2 aOff;
attribute float aRot, aOut;
${PLACE}
varying vec3 vN;
varying vec4 vClip;
varying float vOut;
varying vec2 vL;
void main() {
  float r = aRot + aOut * 14.;
  mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec3 p = position;
  vL = position.xy;
  p.xy = m * p.xy * (1. + aOut * .25);
  p.z += .03 + aOut * 1.1;
  p.y -= max(0., aOut - .55) * 5.;
  vec3 n = normal; n.xy = m * n.xy;
  vN = mat3(modelMatrix * instanceMatrix) * n;
  vOut = aOut;
  vec3 w = place(vec3(aOff, 0.), .05);
  vec3 w2 = mat3(modelMatrix * instanceMatrix) * p * (1. - vK * .6);
  vClip = projectionMatrix * viewMatrix * vec4(w + w2, 1.);
  gl_Position = vClip;
}`

export const BOLT_FRAG = /* glsl */ `
precision highp float;
varying vec3 vN;
varying float vOut, vK;
varying vec2 vL;
${LAMP}
void main() {
  vec3 n = normalize(vN);
  vec3 l = normalize(vec3(uLamp.x * 1.2 - .25, uLamp.y + .8, .55));
  float lamp = max(lampAt(), vOut);
  float d = max(dot(n, l), 0.);
  vec3 c = vec3(.11) + vec3(.62, .6, .57) * d + pow(d, 14.) * .7;
  // hex socket
  vec2 q = abs(vL);
  float hx = max(q.x * .866 + q.y * .5, q.y);
  c *= mix(.25, 1., smoothstep(.026, .031, hx));
  c *= (.25 + 1.1 * lamp) * mix(1., .13, uDim * (1. - min(vOut * 3., 1.)));
  float a = (1. - smoothstep(.65, 1., vOut)) * (1. - smoothstep(.3, .7, vK));
  if (a < .01) discard;
  gl_FragColor = vec4(c, a);
}`

export const LAYER_VERT = /* glsl */ `
uniform float uPad;
varying vec2 vUv;
varying vec3 vNv;
void main() {
  vUv = (uv - .5) * uPad + .5;
  vNv = normalMatrix * vec3(0., 0., 1.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * uPad, position.z, 1.);
}`

export const LAYER_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D map;
uniform float uShadow, uA, uGlow, uPlate, uRatio;
varying vec2 vUv;
varying vec3 vNv;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 uv = clamp(vUv, 0., 1.);
  if (uShadow > 0.) {
    float s = texture2D(map, uv, 3.6).a * .6 + texture2D(map, uv, 5.).a * .4;
    float o = length(max(abs(vUv - .5) - .5, 0.));
    s *= 1. - smoothstep(0., .16, o);
    gl_FragColor = vec4(0., 0., 0., s * uShadow * uA);
    return;
  }
  if (vUv != uv) discard;
  vec4 t = texture2D(map, uv);
  float sheen = pow(max(0., 1. - abs(vNv.x * 1.6 + (vUv.x - vUv.y) * .9 - .1)), 6.) * .1;
  t.rgb += sheen * t.a + uGlow * t.a * .12;
  if (uPlate > 0.) {
    vec2 p = (vUv - .5) * vec2(uRatio, 1.);
    float d = box(p, vec2(uRatio, 1.) * .5, .022);
    float w = fwidth(d);
    t *= 1. - smoothstep(-w, w, d);
  }
  gl_FragColor = t * uA;
}`

export const GRID_FRAG = /* glsl */ `
precision highp float;
uniform float uA;
varying vec2 vUv;
float ln(vec2 p, float s, float w) { vec2 g = abs(fract(p / s - .5) - .5) * s; vec2 f = fwidth(p); vec2 l = 1. - smoothstep(vec2(0.), f * w, g); return max(l.x, l.y); }
void main() {
  vec2 p = (vUv - .5) * 14.;
  float v = ln(p, .25, 1.) * .1 + ln(p, 1.25, 1.2) * .22;
  float r = 1. - smoothstep(2., 6.6, length(p * vec2(.9, 1.2)));
  gl_FragColor = vec4(vec3(1.), 1.) * v * r * uA;
}`
