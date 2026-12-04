/*
 * WebGL shaders for the hero ("Licht durch Daten").
 *
 * One full-screen triangle; the fragment shader draws two layers per pixel:
 *   1. Flowing Electric-Blue light (cheap 2D value-noise, slow movement)
 *   2. An abstract glass object (ray-marched, organic shape) with
 *      fake refraction of the light behind it, an Ice-Blue rim and a
 *      highlight that follows the mouse.
 *
 * Plain WebGL 1 / GLSL ES 1.0 for the widest device support.
 * No libraries – the whole effect is a few kilobytes.
 */

export const vertexShader = /* glsl */ `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const fragmentShader = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uResolution;   // canvas size in pixels
uniform float uTime;        // seconds
uniform vec2 uPointer;      // smoothed pointer, canvas pixels (origin bottom-left)
uniform vec3 uObject;       // object centre (xy, canvas pixels) + radius (z, pixels)
uniform float uSteps;       // ray-march steps (quality)

const vec3 CHARCOAL = vec3(0.067, 0.075, 0.094);
const vec3 ELECTRIC = vec3(0.224, 0.471, 1.0);
const vec3 ICE      = vec3(0.447, 0.780, 1.0);

// ---------------------------------------------------------------- noise --
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.0, 9.0);
    a *= 0.5;
  }
  return v;
}

// ------------------------------------------------------ flowing light --
// uv: pixel position divided by canvas height (aspect-correct)
vec3 lightField(vec2 uv) {
  float t = uTime * 0.035;
  vec2 q = vec2(fbm(uv * 1.3 + vec2(t, -t)), fbm(uv * 1.3 + vec2(-t * 0.8, t * 1.2) + 4.0));
  float n = fbm(uv * 1.8 + q * 1.6 + vec2(0.0, t * 2.0));

  // soft light bands
  float band = smoothstep(0.4, 0.92, n);

  // light source that follows the pointer
  vec2 pointer = uPointer / uResolution.y;
  vec2 d = uv - pointer;
  float pointerLight = exp(-dot(d, d) * 3.2);

  // a fixed, wide light falling in from the top right
  vec2 corner = vec2(uResolution.x / uResolution.y * 0.95, 1.05);
  vec2 c = uv - corner;
  float cornerLight = exp(-dot(c, c) * 1.1);

  vec3 col = CHARCOAL;
  col += ELECTRIC * (band * 0.3 + pointerLight * 0.14 + cornerLight * 0.18);
  col += ICE * pow(band, 4.0) * 0.1;
  return col;
}

// ------------------------------------------------------- glass object --
mat2 rot(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

vec2 tilt() {
  // object leans slightly towards the pointer
  return (uPointer - uObject.xy) / max(uResolution.x, uResolution.y);
}

float shape(vec3 p) {
  float t = uTime * 0.25;
  vec2 lean = tilt();
  p.xz *= rot(t * 0.6 + lean.x * 1.4);
  p.yz *= rot(t * 0.35 - lean.y * 1.4);

  // a sphere, gently deformed into an organic "liquid glass" form
  float d = length(p) - 1.0;
  d += 0.11 * sin(2.6 * p.x + t * 2.0) * sin(2.3 * p.y + t * 1.6) * sin(2.9 * p.z + t * 1.2);
  d += 0.05 * sin(5.1 * p.y - t * 2.4);
  return d * 0.72;
}

vec3 shapeNormal(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.0015;
  return normalize(
    k.xyy * shape(p + k.xyy * e) +
    k.yyx * shape(p + k.yyx * e) +
    k.yxy * shape(p + k.yxy * e) +
    k.xxx * shape(p + k.xxx * e)
  );
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uResolution.y;
  vec3 col = lightField(uv);

  // position relative to the object, in object radii
  vec2 q = (frag - uObject.xy) / uObject.z;
  float r = length(q);

  // Only ray-march close to the object – everything else is just light.
  if (r < 1.55) {
    vec3 ro = vec3(0.0, 0.0, 4.0);
    vec3 rd = normalize(vec3(q, -3.873));
    float t = 2.6;
    float minD = 10.0;
    bool hit = false;

    for (int i = 0; i < 72; i++) {
      if (float(i) >= uSteps) break;
      vec3 p = ro + rd * t;
      float d = shape(p);
      minD = min(minD, d);
      if (d < 0.001) {
        hit = true;
        break;
      }
      t += d;
      if (t > 5.6) break;
    }

    if (hit) {
      vec3 p = ro + rd * t;
      vec3 n = shapeNormal(p);
      vec3 v = -rd;
      float facing = max(dot(n, v), 0.0);
      float fresnel = pow(1.0 - facing, 3.0);

      // "refraction": the flowing light seen through the glass, bent and
      // darkened so the object reads as a dense, deep piece of glass
      vec2 bent = uv - n.xy * 0.22;
      vec3 inside = lightField(bent) * 0.9;
      inside = mix(inside, CHARCOAL * 1.6 + ELECTRIC * 0.16, 0.45);

      // internal reflections: slow bands of light moving through the body
      float caustic = pow(abs(sin(dot(n, vec3(4.2, 2.7, 1.6)) + uTime * 0.45)), 10.0);
      inside += ELECTRIC * caustic * 0.32 * (0.4 + facing);

      // light from the pointer direction (sharp highlight)
      vec3 lightDir = normalize(vec3((uPointer - uObject.xy) / uObject.z * 0.35, 1.3));
      float spec = pow(max(dot(reflect(-lightDir, n), v), 0.0), 48.0);

      // a soft "studio" light strip reflected from above
      vec3 refl = reflect(rd, n);
      float strip = smoothstep(0.55, 0.9, refl.y) * smoothstep(1.0, 0.6, abs(refl.x));

      vec3 glass = inside;
      glass += mix(ELECTRIC, ICE, fresnel * fresnel) * fresnel * 1.1;
      glass += ICE * strip * 0.22;
      glass += vec3(0.88, 0.95, 1.0) * spec * 0.95;

      // soft edge so the silhouette is not jagged
      // fade the very edge into the background → smooth, non-jagged silhouette
      col = mix(col, glass, smoothstep(0.0, 0.14, facing));
    } else {
      // halo around the object
      col += ELECTRIC * exp(-max(minD, 0.0) * 9.0) * 0.18;
    }
  }

  // tiny dither against colour banding in dark gradients
  col += (hash(frag + fract(uTime)) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
`;
