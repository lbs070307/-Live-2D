import React, { useEffect, useRef, useState } from 'react';
import {
  HotspotId,
  LightingMood,
  SCENE_HOTSPOTS,
  SceneHotspot,
  SnowLevel,
  hitTestHotspot,
} from '../scene/hotspots';
import {
  Live2DRigState,
  applyPointerBrush,
  createInitialRigState,
  stepRigState,
  triggerCelebrationImpulse,
  triggerHotspotImpulse,
} from '../scene/physicsState';
import { Live2DWebGLRenderer } from '../scene/webglRenderer';
import { ParticleOverlayRenderer } from '../scene/particleOverlay';
import { HolidayAudioEngine } from '../scene/audioEngine';

const SCENE_IMAGE_PATH = '/assets/aistudio/image_30eb61fb.png';

interface Live2DCanvasProps {
  mood: LightingMood;
  snowLevel: SnowLevel;
  showHotspots: boolean;
  livelyMotion: boolean;
  musicPlaying: boolean;
  muted: boolean;
  celebrationTrigger: number;
  discovered: Set<HotspotId>;
  onInteract: (hotspot: SceneHotspot, baubleIndex: number | null) => void;
}

function moodToWeights(mood: LightingMood): [number, number, number] {
  if (mood === 'hearth') return [0, 1, 0];
  if (mood === 'starlit') return [0, 0, 1];
  return [1, 0, 0];
}

export const Live2DCanvas: React.FC<Live2DCanvasProps> = ({
  mood,
  snowLevel,
  showHotspots,
  livelyMotion,
  musicPlaying,
  muted,
  celebrationTrigger,
  discovered,
  onInteract,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const rigRef = useRef<Live2DRigState>(createInitialRigState());
  const glRendererRef = useRef<Live2DWebGLRenderer | null>(null);
  const overlayRef = useRef<ParticleOverlayRenderer | null>(null);
  const audioRef = useRef<HolidayAudioEngine | null>(null);

  // Smoothly interpolated mood weights & hover glow
  const currentMoodRef = useRef<[number, number, number]>(moodToWeights(mood));
  const targetMoodRef = useRef<[number, number, number]>(moodToWeights(mood));
  const hoverStateRef = useRef({ u: 0.5, v: 0.5, intensity: 0 });
  const lastPointerRef = useRef<{ u: number; v: number; down: boolean }>({
    u: 0.5,
    v: 0.5,
    down: false,
  });

  // Live prop refs for the RAF loop
  const snowLevelRef = useRef(snowLevel);
  const showHotspotsRef = useRef(showHotspots);
  const livelyMotionRef = useRef(livelyMotion);
  const discoveredRef = useRef(discovered);
  const onInteractRef = useRef(onInteract);

  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [hoveredSpot, setHoveredSpot] = useState<{
    hotspot: SceneHotspot;
    xPct: number;
    yPct: number;
  } | null>(null);

  useEffect(() => {
    targetMoodRef.current = moodToWeights(mood);
  }, [mood]);

  useEffect(() => {
    snowLevelRef.current = snowLevel;
  }, [snowLevel]);

  useEffect(() => {
    showHotspotsRef.current = showHotspots;
  }, [showHotspots]);

  useEffect(() => {
    livelyMotionRef.current = livelyMotion;
  }, [livelyMotion]);

  useEffect(() => {
    discoveredRef.current = discovered;
  }, [discovered]);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  // Audio sync
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new HolidayAudioEngine();
    }
    audioRef.current.setOnBeat(() => {
      rigRef.current.musicBeat = 1.0;
    });
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    if (!audioRef.current) return;
    rigRef.current.musicActive = musicPlaying;
    audioRef.current.toggleMusicBox(musicPlaying);
  }, [musicPlaying]);

  // External celebration trigger
  const prevCelebRef = useRef(celebrationTrigger);
  useEffect(() => {
    if (celebrationTrigger !== prevCelebRef.current) {
      prevCelebRef.current = celebrationTrigger;
      triggerCelebrationImpulse(rigRef.current);
      overlayRef.current?.spawnCelebrationCascade();
      audioRef.current?.playCelebrationFanfare();
    }
  }, [celebrationTrigger]);

  // Main WebGL2 + 2D overlay lifecycle & RAF loop
  useEffect(() => {
    const container = containerRef.current;
    const glCanvas = webglCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!container || !glCanvas || !overlayCanvas) return;

    let renderer: Live2DWebGLRenderer | null = null;
    try {
      renderer = new Live2DWebGLRenderer(glCanvas);
    } catch {
      renderer = null;
    }
    glRendererRef.current = renderer;

    const overlay = new ParticleOverlayRenderer(overlayCanvas);
    overlayRef.current = overlay;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = SCENE_IMAGE_PATH;
    img.onload = () => {
      if (renderer) {
        try {
          renderer.setImage(img);
          setLoadState(renderer.ready ? 'ready' : 'fallback');
        } catch {
          setLoadState('fallback');
        }
      } else {
        setLoadState('fallback');
      }
    };
    img.onerror = () => {
      setLoadState('fallback');
    };

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer?.resize(rect.width, rect.height, dpr);
      overlay.resize(rect.width, rect.height, dpr);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const motionScale = prefersReduced
        ? 0.25
        : livelyMotionRef.current
        ? 1.0
        : 0.45;
      const parallaxStrength = prefersReduced
        ? 0.008
        : livelyMotionRef.current
        ? 0.032
        : 0.015;

      const rig = rigRef.current;
      stepRigState(rig, dt, motionScale);

      // Smoothly transition lighting mood weights
      const moodLerp = 1 - Math.exp(-4.2 * dt);
      const cur = currentMoodRef.current;
      const tgt = targetMoodRef.current;
      cur[0] += (tgt[0] - cur[0]) * moodLerp;
      cur[1] += (tgt[1] - cur[1]) * moodLerp;
      cur[2] += (tgt[2] - cur[2]) * moodLerp;

      // Smooth hover intensity
      const hs = hoverStateRef.current;
      const targetHover = rig.hoveredHotspot ? 1.0 : 0.0;
      hs.intensity += (targetHover - hs.intensity) * (1 - Math.exp(-9 * dt));

      if (renderer && renderer.ready) {
        renderer.render(
          rig,
          cur,
          motionScale,
          parallaxStrength,
          hs.u,
          hs.v,
          hs.intensity
        );
      }

      overlay.updateAndRender(
        dt,
        rig,
        cur,
        snowLevelRef.current,
        motionScale,
        parallaxStrength,
        showHotspotsRef.current,
        discoveredRef.current
      );

      // Subtle 3D museum frame tilt driven by look-at
      if (container) {
        const tiltScale = prefersReduced ? 0.5 : livelyMotionRef.current ? 2.6 : 1.1;
        const rotY = rig.lookX * tiltScale;
        const rotX = -rig.lookY * (tiltScale * 0.75);
        container.style.transform = `perspective(1400px) rotateX(${rotX.toFixed(
          2
        )}deg) rotateY(${rotY.toFixed(2)}deg)`;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer?.dispose();
    };
  }, []);

  // Global gentle cursor look-at even outside the frame
  useEffect(() => {
    const handleWindowMove = (e: PointerEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.55));
      const ny = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height * 0.55));
      rigRef.current.targetLookX = Math.max(-1, Math.min(1, nx));
      rigRef.current.targetLookY = Math.max(-1, Math.min(1, ny));
    };

    const handleWindowLeave = () => {
      rigRef.current.targetLookX = 0;
      rigRef.current.targetLookY = 0;
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: true });
    window.addEventListener('pointerleave', handleWindowLeave);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerleave', handleWindowLeave);
    };
  }, []);

  const getLocalUV = (clientX: number, clientY: number): { u: number; v: number } | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    return {
      u: Math.max(0, Math.min(1, u)),
      v: Math.max(0, Math.min(1, v)),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const uv = getLocalUV(e.clientX, e.clientY);
    if (!uv) return;

    const rig = rigRef.current;
    const prev = lastPointerRef.current;
    const velU = uv.u - prev.u;
    const velV = uv.v - prev.v;

    // Feed cursor velocity into wind & hanging ornament brush physics
    rig.windX = Math.max(-2.5, Math.min(2.5, rig.windX + velU * 14));
    rig.windY = Math.max(-2.5, Math.min(2.5, rig.windY + velV * 14));

    const motionScale = livelyMotionRef.current ? 1.0 : 0.45;
    applyPointerBrush(rig, uv.u, uv.v, velU, motionScale);

    // Gentle snow-wand sparkles when dragging or moving swiftly
    if (prev.down || Math.hypot(velU, velV) > 0.014) {
      overlayRef.current?.spawnPointerSparkle(uv.u, uv.v);
    }

    prev.u = uv.u;
    prev.v = uv.v;

    const parallaxStrength = livelyMotionRef.current ? 0.032 : 0.015;
    const hit = hitTestHotspot(uv.u, uv.v, rig.lookX, rig.lookY, parallaxStrength);

    if (hit) {
      rig.hoveredHotspot = hit.hotspot.id;
      rig.hoveredBaubleIndex = hit.baubleIndex;
      hoverStateRef.current.u = hit.hotspot.x;
      hoverStateRef.current.v = hit.hotspot.y;
      setHoveredSpot({
        hotspot: hit.hotspot,
        xPct: Math.min(88, Math.max(12, hit.hotspot.x * 100)),
        yPct: Math.max(8, (hit.hotspot.y - hit.hotspot.ry * 0.72) * 100),
      });
    } else {
      rig.hoveredHotspot = null;
      rig.hoveredBaubleIndex = null;
      setHoveredSpot(null);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    lastPointerRef.current.down = true;
    const uv = getLocalUV(e.clientX, e.clientY);
    if (!uv) return;

    const rig = rigRef.current;
    const parallaxStrength = livelyMotionRef.current ? 0.032 : 0.015;
    const hit = hitTestHotspot(uv.u, uv.v, rig.lookX, rig.lookY, parallaxStrength);

    if (hit) {
      triggerHotspotImpulse(rig, hit.hotspot.id, hit.baubleIndex);
      overlayRef.current?.spawnHotspotBurst(
        hit.hotspot.id,
        uv.u,
        uv.v,
        hit.baubleIndex
      );
      audioRef.current?.playHotspotSound(hit.hotspot.id, hit.baubleIndex);
      onInteractRef.current(hit.hotspot, hit.baubleIndex);
    } else {
      // Gentle snow-sparkle ripple even when tapping open snowy sky
      for (let i = 0; i < 6; i++) {
        overlayRef.current?.spawnPointerSparkle(uv.u, uv.v);
      }
      rig.windX += (uv.u - 0.5) * 1.1;
    }
  };

  const handlePointerUp = () => {
    lastPointerRef.current.down = false;
  };

  const handlePointerLeave = () => {
    lastPointerRef.current.down = false;
    rigRef.current.hoveredHotspot = null;
    rigRef.current.hoveredBaubleIndex = null;
    setHoveredSpot(null);
  };

  const handleKeyboardSpot = (spot: SceneHotspot) => {
    const rig = rigRef.current;
    triggerHotspotImpulse(rig, spot.id, spot.id === 'baubles' ? 0 : null);
    overlayRef.current?.spawnHotspotBurst(
      spot.id,
      spot.x,
      spot.y,
      spot.id === 'baubles' ? 0 : null
    );
    audioRef.current?.playHotspotSound(spot.id, spot.id === 'baubles' ? 0 : null);
    onInteractRef.current(spot, spot.id === 'baubles' ? 0 : null);
  };

  const isDarkMood = mood !== 'daylight';

  return (
    <div className="relative flex items-center justify-center w-full h-full select-none">
      {/* Archival gallery mat & 3D tilt frame strictly preserving the 3:2 (1920x1280) artwork */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className={`relative w-[min(100%,1160px,calc((100dvh-156px)*1.5))] aspect-[3/2] rounded-[14px] overflow-hidden will-change-transform transition-shadow duration-500 ${
          hoveredSpot ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        } ${
          isDarkMood
            ? 'shadow-[0_28px_80px_rgba(0,0,0,0.65)] ring-1 ring-amber-200/20'
            : 'shadow-[0_24px_64px_rgba(32,26,18,0.18)] ring-1 ring-stone-900/10'
        }`}
        role="application"
        aria-label="圣诞奇境可交互 Live 2D 场景，点击画面中的雪人、胡桃夹子、铃铛、礼盒、姜饼屋等元素触发动画与音效"
      >
        {/* WebGL2 Live 2D Mesh Deformation Canvas */}
        <canvas
          ref={webglCanvasRef}
          className={`absolute inset-0 w-full h-full block transition-opacity duration-500 ${
            loadState === 'ready' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Resilient fallback image if WebGL2 is unavailable or still uploading */}
        {loadState !== 'ready' && (
          <img
            src={SCENE_IMAGE_PATH}
            alt="圣诞奇境水彩插画"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Synchronized 2D Snowfall, Fairy Lights, Smoke & Interactive Burst Layer */}
        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Accessible invisible focusable buttons for keyboard exploration */}
        <div className="sr-only">
          {SCENE_HOTSPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => handleKeyboardSpot(spot)}
            >
              {spot.nameZh}：{spot.actionHintZh}
            </button>
          ))}
        </div>

        {/* Quiet, non-intrusive hover label floating gently above hovered subject */}
        <div
          className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full transition-all duration-150 ${
            hoveredSpot ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          style={{
            left: `${hoveredSpot?.xPct ?? 50}%`,
            top: `${hoveredSpot?.yPct ?? 50}%`,
          }}
        >
          {hoveredSpot && (
            <div className="px-3 py-1.5 rounded-lg bg-stone-950/78 backdrop-blur-md text-amber-50 shadow-lg border border-amber-200/20 whitespace-nowrap">
              <span className="text-xs font-medium tracking-wide">
                {hoveredSpot.hotspot.nameZh}
              </span>
              <span className="mx-1.5 text-amber-200/50" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-amber-200/90">
                {hoveredSpot.hotspot.actionHintZh}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
