import { Live2DRigState } from './physicsState';

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec2 aUv;

uniform float uTime;
uniform float uMotionScale;
uniform float uParallaxStrength;
uniform vec2 uLook;
uniform vec2 uWind;

// Skeletal rig uniforms
uniform vec4 uSnowman;     // x: bounce, y: wave, z: blush, w: blink
uniform vec4 uNutcracker;  // x: bounce, y: drumImpulse, z: drumPhase, w: celebration
uniform vec4 uBaubleAngles;
uniform vec2 uBellAngles;
uniform vec4 uLowerA;      // x: gifts, y: candy, z: gingerMan, w: gingerStar
uniform vec4 uLowerB;      // x: gingerHouse, y: stocking, z: bannerPulse, w: musicBeat

out vec2 vUv;
out float vDepth;

const float ASPECT = 1.5; // 1920 / 1280

float gauss(vec2 p, vec2 c, vec2 r) {
  vec2 d = (p - c) / r;
  return exp(-dot(d, d));
}

vec2 rotateAround(vec2 p, vec2 pivot, float angle) {
  vec2 rel = p - pivot;
  rel.x *= ASPECT;
  float ca = cos(angle);
  float sa = sin(angle);
  vec2 rot = vec2(rel.x * ca - rel.y * sa, rel.x * sa + rel.y * ca);
  rot.x /= ASPECT;
  return pivot + rot;
}

float computeDepth(vec2 uv) {
  float d = 0.14;
  // Snowman midground
  d = max(d, 0.72 * gauss(uv, vec2(0.220, 0.285), vec2(0.11, 0.19)));
  // Nutcracker midground
  d = max(d, 0.75 * gauss(uv, vec2(0.785, 0.320), vec2(0.095, 0.24)));
  // Center banner plaque
  d = max(d, 0.66 * gauss(uv, vec2(0.500, 0.205), vec2(0.22, 0.14)));
  // Greeting calligraphy gently elevated over paper sky
  d = max(d, 0.42 * gauss(uv, vec2(0.500, 0.480), vec2(0.18, 0.16)));
  // Hanging glass baubles
  d = max(d, 0.84 * gauss(uv, vec2(0.808, 0.562), vec2(0.13, 0.12)));
  // Stacked gifts left
  d = max(d, 0.88 * gauss(uv, vec2(0.205, 0.550), vec2(0.16, 0.18)));
  // Bottom foreground row: mistletoe, candy, gingerbread, house, stocking, bells
  d = max(d, 0.92 * smoothstep(0.62, 0.82, uv.y));
  // Outer evergreen holly border frame
  float edgeDist = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  d = max(d, 0.88 * (1.0 - smoothstep(0.04, 0.17, edgeDist)));
  return clamp(d, 0.08, 0.96);
}

void main() {
  vec2 uv = aUv;
  float ms = uMotionScale;
  float t = uTime;

  float depth = computeDepth(uv);
  vec2 pos = uv;

  // ------------------------------------------------------------------
  // 1. Snowman Rig (breathing, bounce, head look, scarf flutter, arm wave, pom-pom)
  // ------------------------------------------------------------------
  float snowBreath = sin(t * 2.15) * 0.0032 * ms + uLowerB.w * 0.0025 * ms;
  float snowBounce = uSnowman.x * 0.0042 * ms;

  // Belly & torso breathing + squash-and-stretch
  float bellyW = gauss(uv, vec2(0.220, 0.355), vec2(0.072, 0.095));
  pos.y -= (snowBreath + snowBounce) * bellyW;
  pos.x += (uv.x - 0.220) * (snowBreath * 4.5 - snowBounce * 2.2) * bellyW;

  // Head subtle tilt & cursor look-at
  float headW = gauss(uv, vec2(0.218, 0.232), vec2(0.068, 0.082));
  vec2 headPivot = vec2(0.220, 0.280);
  float headTilt = (sin(t * 1.45) * 0.025 + uLook.x * 0.045 + uSnowman.x * 0.018) * ms;
  pos = mix(pos, rotateAround(pos, headPivot, headTilt), headW * 0.85);
  pos += vec2(uLook.x * 0.0045, uLook.y * 0.0035 - snowBounce * 1.15 - snowBreath * 1.1) * headW * ms;

  // Beanie pom-pom secondary bob
  float pomW = gauss(uv, vec2(0.181, 0.145), vec2(0.036, 0.042));
  pos.x += sin(t * 2.9 + 0.6) * 0.0038 * ms * pomW;
  pos.y += cos(t * 2.9) * 0.0025 * ms * pomW;

  // Red striped scarf dangling tail flutter
  float scarfW = gauss(uv, vec2(0.258, 0.340), vec2(0.040, 0.056));
  float scarfWave = sin(t * 3.4 - uv.y * 28.0) * (0.0045 + abs(uWind.x) * 0.005) * ms;
  pos.x += (scarfWave + uWind.x * 0.006 * ms) * scarfW;
  pos.y += cos(t * 3.4 - uv.y * 20.0) * 0.0018 * ms * scarfW;

  // Stick arm gentle wave & active click wave
  float armW = gauss(uv, vec2(0.284, 0.285), vec2(0.032, 0.045));
  float armAngle = (sin(t * 2.4) * 0.075 + uSnowman.y * 0.065) * ms;
  pos = mix(pos, rotateAround(pos, vec2(0.262, 0.308), armAngle), armW);

  // ------------------------------------------------------------------
  // 2. Nutcracker Drummer Rig (posture breath, head look, rapid drum strike)
  // ------------------------------------------------------------------
  float nutBreath = sin(t * 1.9 + 1.2) * 0.0026 * ms + uLowerB.w * 0.0022 * ms;
  float nutBounce = uNutcracker.x * 0.0036 * ms;
  float nutBodyW = gauss(uv, vec2(0.785, 0.340), vec2(0.068, 0.165));
  pos.y -= (nutBreath + nutBounce) * nutBodyW;

  float nutHeadW = gauss(uv, vec2(0.793, 0.215), vec2(0.062, 0.095));
  float nutHeadTilt = (sin(t * 1.2 + 0.7) * 0.018 + uLook.x * 0.040) * ms;
  pos = mix(pos, rotateAround(pos, vec2(0.790, 0.275), nutHeadTilt), nutHeadW * 0.75);
  pos += vec2(uLook.x * 0.0038, uLook.y * 0.0025) * nutHeadW * ms;

  // Drum & forearms rapid percussion vibration
  float drumW = gauss(uv, vec2(0.774, 0.372), vec2(0.048, 0.056));
  float drumVib = sin(uNutcracker.z) * uNutcracker.y * 0.0055 * ms;
  pos.y += drumVib * drumW;
  pos.x += (uv.x - 0.774) * uNutcracker.y * cos(uNutcracker.z) * 0.11 * drumW * ms;

  // ------------------------------------------------------------------
  // 3. Four Hanging Glass Baubles (Isotropic Pendulum Physics!)
  // ------------------------------------------------------------------
  // Bauble 0: Gold
  float b0W = gauss(uv, vec2(0.727, 0.546), vec2(0.046, 0.066));
  pos = mix(pos, rotateAround(pos, vec2(0.727, 0.455), uBaubleAngles.x * ms), b0W);

  // Bauble 1: Copper
  float b1W = gauss(uv, vec2(0.838, 0.506), vec2(0.044, 0.064));
  pos = mix(pos, rotateAround(pos, vec2(0.838, 0.392), uBaubleAngles.y * ms), b1W);

  // Bauble 2: Red
  float b2W = gauss(uv, vec2(0.794, 0.598), vec2(0.050, 0.068));
  pos = mix(pos, rotateAround(pos, vec2(0.794, 0.500), uBaubleAngles.z * ms), b2W);

  // Bauble 3: Green
  float b3W = gauss(uv, vec2(0.875, 0.600), vec2(0.049, 0.068));
  pos = mix(pos, rotateAround(pos, vec2(0.875, 0.495), uBaubleAngles.w * ms), b3W);

  // ------------------------------------------------------------------
  // 4. Golden Twin Jingle Bells (Coupled Pendulums pivoting at red bow)
  // ------------------------------------------------------------------
  float bellLeftW = gauss(uv, vec2(0.826, 0.786), vec2(0.042, 0.060));
  pos = mix(pos, rotateAround(pos, vec2(0.855, 0.695), uBellAngles.x * ms), bellLeftW);

  float bellRightW = gauss(uv, vec2(0.884, 0.782), vec2(0.042, 0.060));
  pos = mix(pos, rotateAround(pos, vec2(0.855, 0.695), uBellAngles.y * ms), bellRightW);

  // Red bow flutter
  float bowW = gauss(uv, vec2(0.855, 0.706), vec2(0.045, 0.036));
  pos.x += (uBellAngles.x + uBellAngles.y) * 0.008 * bowW * ms;

  // ------------------------------------------------------------------
  // 5. Lower Foreground Props (Gifts, Candy Cane, Gingerbread, Stocking)
  // ------------------------------------------------------------------
  // Stacked gifts squash-bounce
  float giftsW = gauss(uv, vec2(0.205, 0.555), vec2(0.115, 0.135));
  float gB = uLowerA.x * 0.0045 * ms;
  pos.y -= gB * giftsW;
  pos.x += (uv.x - 0.205) * (-gB * 3.2) * giftsW;

  // Candy cane playful tilt
  float candyW = gauss(uv, vec2(0.305, 0.798), vec2(0.048, 0.095));
  pos = mix(pos, rotateAround(pos, vec2(0.320, 0.875), uLowerA.y * 0.055 * ms), candyW);

  // Gingerbread man joyful hop & wiggle
  float gmW = gauss(uv, vec2(0.415, 0.778), vec2(0.060, 0.098));
  float gmIdle = sin(t * 2.5 + 0.5) * 0.0016 * ms;
  pos = mix(pos, rotateAround(pos, vec2(0.415, 0.855), (uLowerA.z * 0.055 + sin(t * 2.2) * 0.012) * ms), gmW);
  pos.y -= (abs(uLowerA.z) * 0.0048 + gmIdle) * gmW * ms;

  // Gingerbread star twirl & pulse
  float starW = gauss(uv, vec2(0.517, 0.776), vec2(0.054, 0.080));
  pos = mix(pos, rotateAround(pos, vec2(0.517, 0.776), (uLowerA.w * 0.085 + sin(t * 1.7) * 0.014) * ms), starW);

  // Gingerbread house cozy pulse
  float houseW = gauss(uv, vec2(0.632, 0.775), vec2(0.062, 0.098));
  float hB = uLowerB.x * 0.0038 * ms;
  pos.y -= hB * houseW;
  pos.x += (uv.x - 0.632) * (-hB * 2.6) * houseW;

  // Knitted stocking bounce & dangle
  float stockW = gauss(uv, vec2(0.742, 0.798), vec2(0.058, 0.105));
  pos = mix(pos, rotateAround(pos, vec2(0.752, 0.725), (uLowerB.y * 0.052 + sin(t * 1.8 + 2.0) * 0.014) * ms), stockW);

  // Banner gentle float & celebration swell
  float bannerW = gauss(uv, vec2(0.498, 0.205), vec2(0.185, 0.105));
  float bannerBreath = (sin(t * 1.55) * 0.0022 + uLowerB.z * 0.0055) * ms;
  pos.y -= bannerBreath * bannerW;

  // ------------------------------------------------------------------
  // 6. Perimeter Pine, Holly & Mistletoe Organic Breeze Field
  // ------------------------------------------------------------------
  float edgeMask = 1.0 - smoothstep(0.04, 0.16, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  float mistletoeW = gauss(uv, vec2(0.178, 0.785), vec2(0.095, 0.105));
  float foliageMask = clamp(edgeMask + mistletoeW * 0.85, 0.0, 1.0);
  // Keep outer 1.5% border pinned gently so frame edges remain crisp
  float frameLock = smoothstep(0.0, 0.025, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  float breezeX = (sin(t * 1.7 + uv.y * 11.0 + uv.x * 5.0) * 0.0026 +
                   sin(t * 3.1 - uv.x * 14.0) * 0.0010 + uWind.x * 0.0045) * ms;
  float breezeY = (cos(t * 1.45 + uv.x * 10.0) * 0.0018 + uWind.y * 0.003) * ms;
  pos += vec2(breezeX, breezeY) * foliageMask * frameLock;

  // ------------------------------------------------------------------
  // 7. 2.5D Depth-Map Parallax Camera Projection
  // ------------------------------------------------------------------
  float parallaxOffset = (depth - 0.35) * uParallaxStrength;
  pos.x += uLook.x * parallaxOffset;
  pos.y += uLook.y * parallaxOffset;

  // Subtle overscan (1.032) so maximum parallax never reveals canvas edges
  vec2 ndc = vec2(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0) * 1.032;

  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = uv;
  vDepth = depth;
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec2 vUv;
in float vDepth;

uniform sampler2D uTexture;
uniform float uTime;
uniform float uMotionScale;
uniform vec2 uLook;
uniform vec3 uMoodWeights; // x: daylight, y: hearth, z: starlit
uniform vec4 uSnowman;     // x: bounce, y: wave, z: blush, w: blink
uniform vec2 uHouseAndBanner; // x: houseGlowBoost, y: bannerPulse
uniform vec3 uHoverInfo;   // x: hoverU, y: hoverV, z: hoverIntensity
uniform float uCelebration;

out vec4 fragColor;

float gauss2(vec2 p, vec2 c, vec2 r) {
  vec2 d = (p - c) / r;
  return exp(-dot(d, d));
}

void main() {
  vec4 tex = texture(uTexture, vUv);
  vec3 col = tex.rgb;
  float t = uTime;

  // ------------------------------------------------------------------
  // 1. Snowman Live 2D Blink & Rosy Watercolor Blush
  // ------------------------------------------------------------------
  if (uSnowman.w > 0.02) {
    float blink = uSnowman.w;
    // Left eye (~0.212, 0.233) & right eye (~0.241, 0.228)
    float lEye = gauss2(vUv, vec2(0.212, 0.233), vec2(0.0085, 0.0115));
    float rEye = gauss2(vUv, vec2(0.241, 0.228), vec2(0.0085, 0.0115));
    float eyePatch = clamp(lEye + rEye, 0.0, 1.0);
    // Warm snowy watercolor skin tone
    vec3 snowTone = vec3(0.935, 0.925, 0.905);
    col = mix(col, snowTone, eyePatch * blink * 0.92);

    // Draw delicate smiling closed-eye curve
    float lArc = exp(-pow((vUv.x - 0.212) / 0.007, 2.0)) *
                 exp(-pow(((vUv.y - 0.234) + pow((vUv.x - 0.212) * 14.0, 2.0) * 0.003) / 0.0018, 2.0));
    float rArc = exp(-pow((vUv.x - 0.241) / 0.007, 2.0)) *
                 exp(-pow(((vUv.y - 0.229) + pow((vUv.x - 0.241) * 14.0, 2.0) * 0.003) / 0.0018, 2.0));
    float smileEyes = clamp(lArc + rArc, 0.0, 1.0);
    col = mix(col, vec3(0.20, 0.16, 0.14), smileEyes * blink * 0.85);
  }

  if (uSnowman.z > 0.01) {
    float cheekL = gauss2(vUv, vec2(0.198, 0.252), vec2(0.014, 0.012));
    float cheekR = gauss2(vUv, vec2(0.250, 0.244), vec2(0.014, 0.012));
    vec3 blushColor = vec3(0.92, 0.45, 0.42);
    col = mix(col, blushColor, clamp(cheekL + cheekR, 0.0, 1.0) * uSnowman.z * 0.34);
  }

  // ------------------------------------------------------------------
  // 2. Atmospheric Lighting Mood Grading (Daylight / Hearth / Starlit Eve)
  // ------------------------------------------------------------------
  float wDay = uMoodWeights.x;
  float wHearth = uMoodWeights.y;
  float wStarlit = uMoodWeights.z;

  // Hearth warm amber candlelit grading
  float hearthLight = 0.72 + 0.38 * gauss2(vUv, vec2(0.50, 0.62), vec2(0.55, 0.52));
  float hearthFlicker = 1.0 + sin(t * 5.3) * 0.015 * uMotionScale + cos(t * 8.7) * 0.01 * uMotionScale;
  vec3 hearthCol = col * vec3(1.06, 0.94, 0.78) * hearthLight * hearthFlicker;
  hearthCol = pow(max(hearthCol, vec3(0.0)), vec3(1.04, 1.01, 0.98));

  // Starlit Eve enchanted winter moonlight grading
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  // Preserve warm reds & golds slightly while washing paper & snow in twilight indigo
  float warmMask = smoothstep(0.08, 0.30, col.r - col.b);
  vec3 moonWash = mix(vec3(0.46, 0.58, 0.82), vec3(0.78, 0.72, 0.68), warmMask * 0.65);
  vec3 starlitCol = col * moonWash;
  // Soft cool moonlit halo near center-top sky
  float moonGlow = gauss2(vUv, vec2(0.50, 0.34), vec2(0.42, 0.36));
  starlitCol += vec3(0.06, 0.10, 0.18) * moonGlow * smoothstep(0.35, 0.95, luma);

  col = col * wDay + hearthCol * wHearth + starlitCol * wStarlit;

  // ------------------------------------------------------------------
  // 3. Gingerbread House Warm Candlelight Windows
  // ------------------------------------------------------------------
  float flicker = 0.86 + 0.14 * sin(t * 6.2 + sin(t * 2.3));
  float winAttic = gauss2(vUv, vec2(0.634, 0.742), vec2(0.014, 0.017));
  float winLeft  = gauss2(vUv, vec2(0.601, 0.793), vec2(0.015, 0.018));
  float winRight = gauss2(vUv, vec2(0.659, 0.808), vec2(0.015, 0.018));
  float winDoor  = gauss2(vUv, vec2(0.629, 0.818), vec2(0.016, 0.024));
  float windows = clamp(winAttic + winLeft + winRight + winDoor * 0.75, 0.0, 1.2);
  float houseHalo = gauss2(vUv, vec2(0.630, 0.792), vec2(0.068, 0.075));

  float candlePower = (0.28 * wDay + 0.72 * wHearth + 1.15 * wStarlit + uHouseAndBanner.x * 0.75) * flicker;
  col += vec3(1.0, 0.72, 0.28) * windows * candlePower * 0.62;
  col += vec3(1.0, 0.64, 0.22) * houseHalo * candlePower * 0.14;

  // ------------------------------------------------------------------
  // 4. Metallic Gold Foil & Ornament Specular Shimmer
  // ------------------------------------------------------------------
  float isGold = smoothstep(0.06, 0.22, col.r - col.b) *
                 smoothstep(0.02, 0.16, col.g - col.b) *
                 smoothstep(0.28, 0.72, luma);

  // Diagonal shimmer band that moves gently with cursor look-at and celebration
  float sweepPos = fract(t * 0.14 + uLook.x * 0.25 + uHouseAndBanner.y * 0.65);
  float diag = vUv.x * 0.75 + vUv.y * 0.45;
  float shimmerBand = exp(-pow((diag - sweepPos * 1.4 + 0.15) * 9.5, 2.0));
  float bannerFocus = gauss2(vUv, vec2(0.498, 0.210), vec2(0.22, 0.12));
  float bellGoldFocus = gauss2(vUv, vec2(0.855, 0.775), vec2(0.09, 0.11));
  float ornamentFocus = gauss2(vUv, vec2(0.805, 0.555), vec2(0.14, 0.12));
  float nutGoldFocus = gauss2(vUv, vec2(0.785, 0.290), vec2(0.08, 0.18));

  float goldMask = isGold * clamp(0.22 + bannerFocus * 1.1 + bellGoldFocus + ornamentFocus + nutGoldFocus, 0.0, 1.3);
  float glint = (shimmerBand * 0.42 + uHouseAndBanner.y * bannerFocus * 0.45 + uCelebration * 0.22) * goldMask;
  col += vec3(1.0, 0.90, 0.62) * glint;

  // ------------------------------------------------------------------
  // 5. Subtle Organic Hover Warmth & Soft Gallery Vignette
  // ------------------------------------------------------------------
  if (uHoverInfo.z > 0.01) {
    float hoverGlow = gauss2(vUv, uHoverInfo.xy, vec2(0.085, 0.11));
    col += vec3(1.0, 0.93, 0.76) * hoverGlow * uHoverInfo.z * 0.10;
  }

  // Gentle depth-aware vignette
  vec2 centered = vUv - 0.5;
  float vig = 1.0 - dot(centered, centered) * (0.14 * wDay + 0.34 * wHearth + 0.46 * wStarlit);
  col *= clamp(vig, 0.65, 1.02);

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to create WebGL program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Unknown program link error';
    gl.deleteProgram(program);
    throw new Error(info);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

export class Live2DWebGLRenderer {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private texture: WebGLTexture | null = null;
  private indexCount = 0;

  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  public ready = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: false,
    });
    if (!gl) return;
    this.gl = gl;
    this.initPipeline();
  }

  private initPipeline(): void {
    const gl = this.gl;
    if (!gl) return;

    this.program = createProgram(gl);
    gl.useProgram(this.program);

    // Build dense 128 x 84 mesh grid for silky-smooth Live 2D skeletal deformation
    const cols = 128;
    const rows = 84;
    const vertices = new Float32Array((cols + 1) * (rows + 1) * 2);
    let vIdx = 0;
    for (let y = 0; y <= rows; y++) {
      const v = y / rows;
      for (let x = 0; x <= cols; x++) {
        const u = x / cols;
        vertices[vIdx++] = u;
        vertices[vIdx++] = v;
      }
    }

    const indices = new Uint32Array(cols * rows * 6);
    let iIdx = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tl = y * (cols + 1) + x;
        const tr = tl + 1;
        const bl = (y + 1) * (cols + 1) + x;
        const br = bl + 1;
        indices[iIdx++] = tl;
        indices[iIdx++] = bl;
        indices[iIdx++] = tr;
        indices[iIdx++] = tr;
        indices[iIdx++] = bl;
        indices[iIdx++] = br;
      }
    }
    this.indexCount = indices.length;

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const aUv = gl.getAttribLocation(this.program, 'aUv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    const uniformNames = [
      'uTexture',
      'uTime',
      'uMotionScale',
      'uParallaxStrength',
      'uLook',
      'uWind',
      'uSnowman',
      'uNutcracker',
      'uBaubleAngles',
      'uBellAngles',
      'uLowerA',
      'uLowerB',
      'uMoodWeights',
      'uHouseAndBanner',
      'uHoverInfo',
      'uCelebration',
    ];
    for (const name of uniformNames) {
      this.uniforms[name] = gl.getUniformLocation(this.program, name);
    }
  }

  public setImage(image: HTMLImageElement): void {
    const gl = this.gl;
    if (!gl) return;

    if (this.texture) {
      gl.deleteTexture(this.texture);
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);

    this.texture = tex;
    this.ready = true;
  }

  public resize(width: number, height: number, dpr: number): void {
    const gl = this.gl;
    if (!gl) return;
    const pixelW = Math.max(1, Math.round(width * dpr));
    const pixelH = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }
    gl.viewport(0, 0, pixelW, pixelH);
  }

  public render(
    state: Live2DRigState,
    moodWeights: [number, number, number],
    motionScale: number,
    parallaxStrength: number,
    hoverU: number,
    hoverV: number,
    hoverIntensity: number
  ): void {
    const gl = this.gl;
    if (!gl || !this.program || !this.vao || !this.texture || !this.ready) return;

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.uniforms.uTexture, 0);

    gl.uniform1f(this.uniforms.uTime, state.time);
    gl.uniform1f(this.uniforms.uMotionScale, motionScale);
    gl.uniform1f(this.uniforms.uParallaxStrength, parallaxStrength);
    gl.uniform2f(this.uniforms.uLook, state.lookX, state.lookY);
    gl.uniform2f(this.uniforms.uWind, state.windX, state.windY);

    gl.uniform4f(
      this.uniforms.uSnowman,
      state.snowmanBounce.value,
      state.snowmanWave.value,
      state.snowmanBlush,
      state.snowmanBlink
    );

    gl.uniform4f(
      this.uniforms.uNutcracker,
      state.nutcrackerBounce.value,
      state.drumImpulse,
      state.drumPhase,
      state.celebration
    );

    gl.uniform4f(
      this.uniforms.uBaubleAngles,
      state.baubles[0].angle,
      state.baubles[1].angle,
      state.baubles[2].angle,
      state.baubles[3].angle
    );

    gl.uniform2f(
      this.uniforms.uBellAngles,
      state.bellLeft.angle,
      state.bellRight.angle
    );

    gl.uniform4f(
      this.uniforms.uLowerA,
      state.giftsBounce.value,
      state.candyBounce.value,
      state.gingerManBounce.value,
      state.gingerStarSpin.value
    );

    gl.uniform4f(
      this.uniforms.uLowerB,
      state.gingerHouseBounce.value,
      state.stockingBounce.value,
      state.bannerPulse,
      state.musicBeat
    );

    gl.uniform3f(
      this.uniforms.uMoodWeights,
      moodWeights[0],
      moodWeights[1],
      moodWeights[2]
    );

    gl.uniform2f(
      this.uniforms.uHouseAndBanner,
      state.houseGlowBoost,
      state.bannerPulse
    );

    gl.uniform3f(this.uniforms.uHoverInfo, hoverU, hoverV, hoverIntensity);
    gl.uniform1f(this.uniforms.uCelebration, state.celebration);

    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.texture) gl.deleteTexture(this.texture);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.program) gl.deleteProgram(this.program);
    this.ready = false;
  }
}
