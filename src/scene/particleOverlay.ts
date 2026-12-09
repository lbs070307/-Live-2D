import {
  BAUBLES,
  HotspotId,
  SCENE_HOTSPOTS,
  SnowLevel,
  projectParallaxUV,
} from './hotspots';
import { Live2DRigState } from './physicsState';

interface Snowflake {
  x: number; // 0..1
  y: number; // 0..1
  depth: number; // 0.15..1.0
  radius: number;
  speedY: number;
  driftPhase: number;
  driftFreq: number;
  opacity: number;
  crystal: boolean;
  rotation: number;
  rotSpeed: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'star' | 'circle' | 'note' | 'ring' | 'smoke' | 'confetti';
  rotation: number;
  rotSpeed: number;
  glyph?: string;
}

interface FairyLight {
  u: number;
  v: number;
  depth: number;
  phase: number;
  speed: number;
  hue: 'gold' | 'warm' | 'amber' | 'crimson';
  size: number;
}

// Hand-placed fairy lights nestled organically into the watercolor pine & holly border
const FAIRY_LIGHTS: FairyLight[] = [
  // Top left pine & holly
  { u: 0.085, v: 0.125, depth: 0.88, phase: 0.1, speed: 2.1, hue: 'gold', size: 1.0 },
  { u: 0.145, v: 0.088, depth: 0.86, phase: 1.2, speed: 1.8, hue: 'warm', size: 0.9 },
  { u: 0.072, v: 0.255, depth: 0.86, phase: 2.4, speed: 2.3, hue: 'amber', size: 0.95 },
  { u: 0.102, v: 0.345, depth: 0.84, phase: 3.1, speed: 1.9, hue: 'gold', size: 0.85 },
  // Center banner garland
  { u: 0.348, v: 0.118, depth: 0.72, phase: 0.7, speed: 2.4, hue: 'gold', size: 1.05 },
  { u: 0.425, v: 0.088, depth: 0.72, phase: 1.9, speed: 2.0, hue: 'warm', size: 0.9 },
  { u: 0.578, v: 0.092, depth: 0.72, phase: 2.8, speed: 2.2, hue: 'gold', size: 0.95 },
  { u: 0.652, v: 0.128, depth: 0.72, phase: 4.0, speed: 1.7, hue: 'amber', size: 1.0 },
  { u: 0.335, v: 0.285, depth: 0.70, phase: 5.1, speed: 2.5, hue: 'warm', size: 0.85 },
  { u: 0.665, v: 0.295, depth: 0.70, phase: 0.4, speed: 2.1, hue: 'gold', size: 0.85 },
  // Top right pine & holly
  { u: 0.852, v: 0.095, depth: 0.88, phase: 1.5, speed: 2.2, hue: 'gold', size: 1.0 },
  { u: 0.918, v: 0.135, depth: 0.88, phase: 2.9, speed: 1.9, hue: 'amber', size: 1.05 },
  { u: 0.935, v: 0.275, depth: 0.86, phase: 4.3, speed: 2.3, hue: 'warm', size: 0.9 },
  { u: 0.915, v: 0.420, depth: 0.86, phase: 5.6, speed: 1.8, hue: 'gold', size: 0.95 },
  // Bottom corners & mistletoe
  { u: 0.078, v: 0.720, depth: 0.90, phase: 0.9, speed: 2.0, hue: 'warm', size: 0.9 },
  { u: 0.115, v: 0.895, depth: 0.92, phase: 2.2, speed: 2.4, hue: 'gold', size: 1.0 },
  { u: 0.235, v: 0.920, depth: 0.90, phase: 3.7, speed: 1.8, hue: 'amber', size: 0.85 },
  { u: 0.912, v: 0.885, depth: 0.92, phase: 4.8, speed: 2.1, hue: 'gold', size: 1.05 },
  { u: 0.935, v: 0.680, depth: 0.90, phase: 1.1, speed: 2.5, hue: 'warm', size: 0.85 },
  { u: 0.775, v: 0.925, depth: 0.90, phase: 3.3, speed: 1.9, hue: 'crimson', size: 0.8 },
];

const LIGHT_COLORS: Record<FairyLight['hue'], [string, string]> = {
  gold: ['rgba(255, 240, 186, 1)', 'rgba(246, 188, 76, 0)'],
  warm: ['rgba(255, 247, 224, 1)', 'rgba(255, 214, 130, 0)'],
  amber: ['rgba(255, 214, 140, 1)', 'rgba(232, 132, 48, 0)'],
  crimson: ['rgba(255, 188, 178, 1)', 'rgba(218, 68, 68, 0)'],
};

export class ParticleOverlayRenderer {
  private ctx: CanvasRenderingContext2D | null = null;
  private width = 1;
  private height = 1;
  private dpr = 1;

  private snowflakes: Snowflake[] = [];
  private bursts: BurstParticle[] = [];
  private smokeTimer = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d');
    this.initSnowflakes(145);
  }

  private initSnowflakes(count: number): void {
    this.snowflakes = [];
    for (let i = 0; i < count; i++) {
      const depth = 0.15 + Math.random() * 0.85;
      this.snowflakes.push({
        x: Math.random(),
        y: Math.random(),
        depth,
        radius: 1.2 + depth * 3.4,
        speedY: 0.022 + depth * 0.055 + Math.random() * 0.015,
        driftPhase: Math.random() * Math.PI * 2,
        driftFreq: 0.7 + Math.random() * 1.4,
        opacity: 0.25 + depth * 0.65,
        crystal: depth > 0.58 && Math.random() > 0.55,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.2,
      });
    }
  }

  public resize(width: number, height: number, dpr: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = dpr;
    const pw = Math.round(this.width * dpr);
    const ph = Math.round(this.height * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
  }

  public spawnPointerSparkle(u: number, v: number): void {
    if (this.bursts.length > 260) return;
    this.bursts.push({
      x: u + (Math.random() - 0.5) * 0.008,
      y: v + (Math.random() - 0.5) * 0.008,
      vx: (Math.random() - 0.5) * 0.025,
      vy: -0.015 - Math.random() * 0.025,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.35,
      size: 2.2 + Math.random() * 2.4,
      color: Math.random() > 0.35 ? '#FFF5D6' : '#F4C96B',
      kind: Math.random() > 0.5 ? 'star' : 'circle',
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 4,
    });
  }

  public spawnHotspotBurst(
    id: HotspotId,
    u: number,
    v: number,
    baubleIndex: number | null
  ): void {
    switch (id) {
      case 'snowman': {
        for (let i = 0; i < 18; i++) {
          const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
          const spd = 0.04 + Math.random() * 0.09;
          this.bursts.push({
            x: u,
            y: v - 0.02,
            vx: Math.cos(ang) * spd * 0.8,
            vy: Math.sin(ang) * spd - 0.03,
            life: 0,
            maxLife: 0.8 + Math.random() * 0.5,
            size: 3 + Math.random() * 3.5,
            color: i % 3 === 0 ? '#FFE8A3' : '#FFFFFF',
            kind: i % 2 === 0 ? 'star' : 'circle',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 4,
          });
        }
        break;
      }

      case 'nutcracker': {
        // Golden drum acoustic ring
        this.bursts.push({
          x: 0.774,
          y: 0.372,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 0.65,
          size: 16,
          color: '#F5C45E',
          kind: 'ring',
          rotation: 0,
          rotSpeed: 0,
        });
        const glyphs = ['♪', '♫', '♬'];
        for (let i = 0; i < 5; i++) {
          this.bursts.push({
            x: 0.774 + (Math.random() - 0.5) * 0.045,
            y: 0.345 + (Math.random() - 0.5) * 0.03,
            vx: (Math.random() - 0.5) * 0.055,
            vy: -0.075 - Math.random() * 0.05,
            life: 0,
            maxLife: 1.15 + Math.random() * 0.45,
            size: 15 + Math.random() * 7,
            color: i % 2 === 0 ? '#F4BE52' : '#D9433B',
            kind: 'note',
            rotation: (Math.random() - 0.5) * 0.35,
            rotSpeed: (Math.random() - 0.5) * 1.1,
            glyph: glyphs[i % glyphs.length],
          });
        }
        break;
      }

      case 'baubles': {
        const b = BAUBLES[baubleIndex ?? 0];
        this.bursts.push({
          x: b.x,
          y: b.y,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 0.7,
          size: 18,
          color: b.color,
          kind: 'ring',
          rotation: 0,
          rotSpeed: 0,
        });
        for (let i = 0; i < 12; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.035 + Math.random() * 0.075;
          this.bursts.push({
            x: b.x,
            y: b.y,
            vx: Math.cos(ang) * spd * 0.75,
            vy: Math.sin(ang) * spd - 0.015,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.4,
            size: 3 + Math.random() * 3,
            color: i % 2 === 0 ? '#FFF7DB' : b.color,
            kind: 'star',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 5,
          });
        }
        break;
      }

      case 'bells': {
        this.bursts.push({
          x: 0.855,
          y: 0.775,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 0.75,
          size: 22,
          color: '#F4C65D',
          kind: 'ring',
          rotation: 0,
          rotSpeed: 0,
        });
        for (let i = 0; i < 14; i++) {
          const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
          const spd = 0.05 + Math.random() * 0.09;
          this.bursts.push({
            x: 0.855 + (Math.random() - 0.5) * 0.04,
            y: 0.76,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.85 + Math.random() * 0.4,
            size: 3.5 + Math.random() * 3,
            color: i % 3 === 0 ? '#D9433B' : '#FAD275',
            kind: i % 4 === 0 ? 'note' : 'star',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 4,
            glyph: '♪',
          });
        }
        break;
      }

      case 'gifts': {
        const palette = ['#F5C45E', '#D9433B', '#2E7D4F', '#FFF6DC', '#E07A47'];
        for (let i = 0; i < 26; i++) {
          const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
          const spd = 0.06 + Math.random() * 0.14;
          this.bursts.push({
            x: u + (Math.random() - 0.5) * 0.06,
            y: v - 0.02,
            vx: Math.cos(ang) * spd * 0.85,
            vy: Math.sin(ang) * spd - 0.04,
            life: 0,
            maxLife: 1.0 + Math.random() * 0.6,
            size: 3.2 + Math.random() * 3.5,
            color: palette[i % palette.length],
            kind: i % 2 === 0 ? 'confetti' : 'star',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 7,
          });
        }
        break;
      }

      case 'gingerbread_house': {
        // Extra warm chimney puffs & cozy sparks
        for (let i = 0; i < 7; i++) {
          this.bursts.push({
            x: 0.678 + (Math.random() - 0.5) * 0.012,
            y: 0.706,
            vx: 0.008 + Math.random() * 0.015,
            vy: -0.042 - Math.random() * 0.025,
            life: 0,
            maxLife: 1.6 + Math.random() * 0.8,
            size: 7 + Math.random() * 6,
            color: '#FFF8EB',
            kind: 'smoke',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 0.8,
          });
        }
        for (let i = 0; i < 10; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.025 + Math.random() * 0.055;
          this.bursts.push({
            x: 0.632,
            y: 0.78,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.02,
            life: 0,
            maxLife: 0.9,
            size: 3 + Math.random() * 2.5,
            color: '#FFD17A',
            kind: 'star',
            rotation: Math.random() * Math.PI,
            rotSpeed: 3,
          });
        }
        break;
      }

      case 'banner': {
        this.spawnCelebrationCascade();
        break;
      }

      default: {
        // Candy cane, Gingerbread Man, Gingerbread Star, Stocking
        const colors =
          id === 'candycane'
            ? ['#D9433B', '#FFFFFF', '#FFD88A']
            : id === 'stocking'
            ? ['#D9433B', '#3E8255', '#F7C96B']
            : ['#F5C45E', '#FFF6E0', '#E38B4F'];
        for (let i = 0; i < 16; i++) {
          const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
          const spd = 0.04 + Math.random() * 0.085;
          this.bursts.push({
            x: u,
            y: v,
            vx: Math.cos(ang) * spd * 0.78,
            vy: Math.sin(ang) * spd - 0.035,
            life: 0,
            maxLife: 0.8 + Math.random() * 0.45,
            size: 3 + Math.random() * 3.2,
            color: colors[i % colors.length],
            kind: i % 3 === 0 ? 'circle' : 'star',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 5,
          });
        }
        break;
      }
    }
  }

  public spawnCelebrationCascade(): void {
    const palette = ['#F8CF6D', '#FFF6D6', '#DF4B43', '#3E8B5A', '#F39B53'];
    for (let i = 0; i < 55; i++) {
      this.bursts.push({
        x: 0.14 + Math.random() * 0.72,
        y: 0.08 + Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.09,
        vy: -0.02 - Math.random() * 0.06,
        life: 0,
        maxLife: 1.5 + Math.random() * 1.1,
        size: 3.5 + Math.random() * 4,
        color: palette[i % palette.length],
        kind: i % 3 === 0 ? 'confetti' : 'star',
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 6,
      });
    }
    this.bursts.push({
      x: 0.498,
      y: 0.212,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.9,
      size: 36,
      color: '#F5CA69',
      kind: 'ring',
      rotation: 0,
      rotSpeed: 0,
    });
  }

  public updateAndRender(
    dt: number,
    state: Live2DRigState,
    moodWeights: [number, number, number],
    snowLevel: SnowLevel,
    motionScale: number,
    parallaxStrength: number,
    showHotspots: boolean,
    discovered: Set<HotspotId>
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const w = this.width;
    const h = this.height;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, w, h);

    // ------------------------------------------------------------------
    // 1. Subtle Ambient Chimney Smoke from Gingerbread House
    // ------------------------------------------------------------------
    this.smokeTimer += dt * (0.65 + state.houseGlowBoost * 0.8 + moodWeights[2] * 0.6);
    if (this.smokeTimer > 0.72 && motionScale > 0.1) {
      this.smokeTimer = 0;
      this.bursts.push({
        x: 0.678 + (Math.random() - 0.5) * 0.006,
        y: 0.706,
        vx: 0.006 + state.windX * 0.015,
        vy: -0.028 - Math.random() * 0.012,
        life: 0,
        maxLife: 2.1 + Math.random() * 0.7,
        size: 5 + Math.random() * 4,
        color: '#FFF9EF',
        kind: 'smoke',
        rotation: Math.random() * Math.PI,
        rotSpeed: 0.4,
      });
    }

    // ------------------------------------------------------------------
    // 2. Twinkling Evergreen Border Fairy Lights
    // ------------------------------------------------------------------
    const lightIntensity =
      0.24 * moodWeights[0] +
      0.72 * moodWeights[1] +
      1.05 * moodWeights[2] +
      state.celebration * 0.45 +
      state.musicBeat * 0.25;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < FAIRY_LIGHTS.length; i++) {
      const fl = FAIRY_LIGHTS[i];
      const p = projectParallaxUV(
        fl.u,
        fl.v,
        fl.depth,
        state.lookX,
        state.lookY,
        parallaxStrength
      );
      const twinkle =
        0.55 +
        0.45 * Math.sin(state.time * fl.speed + fl.phase) * Math.cos(state.time * 0.7 + fl.phase);
      const alpha = Math.min(1, twinkle * lightIntensity);
      if (alpha < 0.04) continue;

      const px = p.x * w;
      const py = p.y * h;
      const glowR = (10 + fl.size * 12) * (w / 1100) * (0.85 + twinkle * 0.35);

      const [inner, outer] = LIGHT_COLORS[fl.hue];
      const grad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
      grad.addColorStop(0, inner);
      grad.addColorStop(0.28, inner.replace('1)', `${(alpha * 0.55).toFixed(3)})`));
      grad.addColorStop(1, outer);

      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Tiny crisp core sparkle in Hearth & Starlit modes
      if (alpha > 0.45) {
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = '#FFFDF5';
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.2, glowR * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // ------------------------------------------------------------------
    // 3. Multi-Depth Parallax Snowflakes with Mouse Wind Swirl
    // ------------------------------------------------------------------
    const snowCount =
      snowLevel === 'gentle' ? 52 : snowLevel === 'flurry' ? 98 : this.snowflakes.length;
    const speedMult =
      (snowLevel === 'gentle' ? 0.72 : snowLevel === 'flurry' ? 1.05 : 1.55) *
      (0.2 + 0.8 * motionScale);

    const snowTint =
      moodWeights[2] > 0.5
        ? 'rgba(226, 239, 255, '
        : moodWeights[1] > 0.5
        ? 'rgba(255, 246, 232, '
        : 'rgba(255, 253, 248, ';

    for (let i = 0; i < snowCount; i++) {
      const f = this.snowflakes[i];
      f.y += f.speedY * speedMult * dt;
      const sway = Math.sin(state.time * f.driftFreq + f.driftPhase) * 0.014 * f.depth;
      f.x += (sway + state.windX * 0.055 * f.depth) * speedMult * dt;
      f.rotation += f.rotSpeed * dt;

      if (f.y > 1.04) {
        f.y = -0.04;
        f.x = Math.random();
      }
      if (f.x < -0.05) f.x = 1.05;
      if (f.x > 1.05) f.x = -0.05;

      const p = projectParallaxUV(
        f.x,
        f.y,
        f.depth,
        state.lookX,
        state.lookY,
        parallaxStrength * 1.45
      );
      const sx = p.x * w;
      const sy = p.y * h;
      const r = f.radius * (w / 1050);

      // Soften slightly on light daylight paper so text stays effortlessly legible
      const alpha = f.opacity * (0.72 * moodWeights[0] + 0.85 * moodWeights[1] + 0.98 * moodWeights[2]);

      if (f.crystal) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(f.rotation);
        ctx.strokeStyle = `${snowTint}${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, r * 0.24);
        ctx.beginPath();
        for (let arm = 0; arm < 3; arm++) {
          const ang = (Math.PI / 3) * arm;
          const dx = Math.cos(ang) * r * 1.4;
          const dy = Math.sin(ang) * r * 1.4;
          ctx.moveTo(-dx, -dy);
          ctx.lineTo(dx, dy);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.4);
        grad.addColorStop(0, `${snowTint}${alpha.toFixed(3)})`);
        grad.addColorStop(1, `${snowTint}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ------------------------------------------------------------------
    // 4. Interactive Bursts, Music Notes, Chimney Smoke & Chime Rings
    // ------------------------------------------------------------------
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bursts.splice(i, 1);
        continue;
      }

      const progress = b.life / b.maxLife;
      const fade =
        b.kind === 'smoke'
          ? Math.sin(progress * Math.PI) * 0.42
          : 1 - progress * progress;

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rotation += b.rotSpeed * dt;

      if (b.kind === 'confetti' || b.kind === 'star' || b.kind === 'circle') {
        b.vy += 0.14 * dt; // soft festive gravity
        b.vx *= Math.exp(-1.5 * dt);
      } else if (b.kind === 'smoke') {
        b.vx += Math.sin(state.time * 2 + i) * 0.008 * dt;
      }

      const p = projectParallaxUV(b.x, b.y, 0.85, state.lookX, state.lookY, parallaxStrength);
      const px = p.x * w;
      const py = p.y * h;
      const scale = w / 1050;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fade));

      if (b.kind === 'ring') {
        const ringR = (b.size + progress * 58) * scale;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = Math.max(1.2, (1 - progress) * 3.2 * scale);
        ctx.beginPath();
        ctx.arc(px, py, ringR, 0, Math.PI * 2);
        ctx.stroke();
      } else if (b.kind === 'smoke') {
        const smokeR = (b.size + progress * 16) * scale;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, smokeR);
        grad.addColorStop(0, 'rgba(255, 250, 242, 0.55)');
        grad.addColorStop(1, 'rgba(255, 250, 242, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, smokeR, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'note' && b.glyph) {
        ctx.translate(px, py);
        ctx.rotate(b.rotation);
        ctx.font = `600 ${Math.round(b.size * scale)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = b.color;
        ctx.shadowColor = 'rgba(255, 245, 210, 0.7)';
        ctx.shadowBlur = 6;
        ctx.fillText(b.glyph, 0, 0);
      } else if (b.kind === 'star') {
        this.drawFourPointStar(ctx, px, py, b.size * scale * (1 - progress * 0.35), b.rotation, b.color);
      } else if (b.kind === 'confetti') {
        ctx.translate(px, py);
        ctx.rotate(b.rotation);
        ctx.fillStyle = b.color;
        const sw = b.size * scale * 1.4;
        const sh = b.size * scale * 0.75 * Math.cos(b.life * 9);
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      } else {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(px, py, b.size * scale * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // ------------------------------------------------------------------
    // 5. Optional Refined Discovery Hotspot Rings & Hover Halo
    // ------------------------------------------------------------------
    if (showHotspots || state.hoveredHotspot) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.1);
      for (const spot of SCENE_HOTSPOTS) {
        const isHovered = state.hoveredHotspot === spot.id;
        if (!showHotspots && !isHovered) continue;

        let targetX = spot.x;
        let targetY = spot.y;
        if (spot.id === 'baubles' && isHovered && state.hoveredBaubleIndex !== null) {
          targetX = BAUBLES[state.hoveredBaubleIndex].x;
          targetY = BAUBLES[state.hoveredBaubleIndex].y;
        }

        const p = projectParallaxUV(
          targetX,
          targetY,
          spot.depth,
          state.lookX,
          state.lookY,
          parallaxStrength
        );
        const cx = p.x * w;
        const cy = p.y * h;
        const baseR = (isHovered ? 18 : 11) * (w / 1100);
        const isFound = discovered.has(spot.id);

        ctx.save();
        if (showHotspots) {
          // Delicate double gold museum-guide ring
          const ringColor = isFound ? 'rgba(218, 174, 88, 0.85)' : 'rgba(255, 244, 210, 0.92)';
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = isHovered ? 2.1 : 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR + pulse * 3.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = isFound ? 'rgba(218, 174, 88, 0.25)' : 'rgba(182, 58, 52, 0.35)';
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(4, baseR * 0.42), 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFDF7';
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2.2, baseR * 0.2), 0, Math.PI * 2);
          ctx.fill();
        } else if (isHovered) {
          // Subtle non-intrusive golden sparkle ring when hovering
          const grad = ctx.createRadialGradient(cx, cy, baseR * 0.4, cx, cy, baseR * 2.2);
          grad.addColorStop(0, 'rgba(255, 236, 178, 0.22)');
          grad.addColorStop(0.7, 'rgba(240, 192, 92, 0.14)');
          grad.addColorStop(1, 'rgba(240, 192, 92, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawFourPointStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    rot: number,
    color: string
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    const inner = radius * 0.32;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? radius : inner;
      const a = (Math.PI / 4) * i;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
