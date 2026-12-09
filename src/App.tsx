import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloudSnow,
  Compass,
  Flame,
  Maximize2,
  Minimize2,
  Moon,
  Music,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { Live2DCanvas } from './components/Live2DCanvas';
import {
  HotspotId,
  LightingMood,
  SCENE_HOTSPOTS,
  SceneHotspot,
  SnowLevel,
} from './scene/hotspots';

interface ActiveBlessing {
  id: number;
  titleZh: string;
  titleEn: string;
  textZh: string;
  textEn: string;
  isFinale?: boolean;
}

const TOTAL_HOTSPOTS = SCENE_HOTSPOTS.length;

export default function App() {
  const [mood, setMood] = useState<LightingMood>('daylight');
  const [snowLevel, setSnowLevel] = useState<SnowLevel>('flurry');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showHotspots, setShowHotspots] = useState(false);
  const [livelyMotion, setLivelyMotion] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [discovered, setDiscovered] = useState<Set<HotspotId>>(() => new Set());
  const [celebrationCount, setCelebrationCount] = useState(0);
  const [blessing, setBlessing] = useState<ActiveBlessing | null>(null);

  const blessingTimerRef = useRef<number | null>(null);
  const blessingCounterRef = useRef(0);
  const finaleShownRef = useRef(false);

  const showTemporaryBlessing = useCallback((next: Omit<ActiveBlessing, 'id'>, durationMs = 4600) => {
    if (blessingTimerRef.current !== null) {
      window.clearTimeout(blessingTimerRef.current);
    }
    blessingCounterRef.current += 1;
    setBlessing({ ...next, id: blessingCounterRef.current });
    blessingTimerRef.current = window.setTimeout(() => {
      setBlessing(null);
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (blessingTimerRef.current !== null) {
        window.clearTimeout(blessingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleInteract = useCallback(
    (hotspot: SceneHotspot) => {
      const choice =
        hotspot.blessings[Math.floor(Math.random() * hotspot.blessings.length)];

      setDiscovered((prev) => {
        if (prev.has(hotspot.id)) return prev;
        const next = new Set(prev);
        next.add(hotspot.id);

        if (next.size === TOTAL_HOTSPOTS && !finaleShownRef.current) {
          finaleShownRef.current = true;
          window.setTimeout(() => {
            setCelebrationCount((c) => c + 1);
            showTemporaryBlessing(
              {
                titleZh: '圣诞奇境全部点亮',
                titleEn: 'All 11 Holiday Wonders Discovered',
                textZh: '你唤醒了画中的每一个冬日细节，愿 2026 年喜乐常伴、星光满途！',
                textEn: 'Every corner of the winter card is awake — wishing you a luminous 2026!',
                isFinale: true,
              },
              6500
            );
          }, 550);
        }
        return next;
      });

      showTemporaryBlessing({
        titleZh: hotspot.nameZh,
        titleEn: hotspot.nameEn,
        textZh: choice.zh,
        textEn: choice.en,
      });
    },
    [showTemporaryBlessing]
  );

  const handleCelebrate = () => {
    setCelebrationCount((c) => c + 1);
    showTemporaryBlessing({
      titleZh: '圣诞快乐 · 2026',
      titleEn: 'Merry Christmas',
      textZh: '全场冬日角色随钟声起舞，愿欢喜、安宁与温暖常伴左右。',
      textEn: 'Wishing you joy, peace, and happiness this holiday season.',
    });
  };

  const cycleSnow = () => {
    setSnowLevel((prev) =>
      prev === 'gentle' ? 'flurry' : prev === 'flurry' ? 'blizzard' : 'gentle'
    );
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const snowLabel =
    snowLevel === 'gentle' ? '微雪' : snowLevel === 'flurry' ? '飞雪' : '暴雪';

  const isDark = mood !== 'daylight';

  const backdropClass =
    mood === 'starlit'
      ? 'bg-[#0D1622] text-[#EDF2FA]'
      : mood === 'hearth'
      ? 'bg-[#1D1713] text-[#F5EDE1]'
      : 'bg-[#F2EDE4] text-[#1C2A21]';

  const surfaceBarClass = isDark
    ? 'bg-stone-950/65 border-amber-200/15 text-amber-50'
    : 'bg-white/75 border-stone-900/10 text-stone-800';

  const subtleTextClass = isDark ? 'text-amber-100/70' : 'text-stone-600';

  const controlButtonBase =
    'inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 cursor-pointer';

  const inactiveControl = isDark
    ? 'text-amber-100/80 hover:bg-white/10 hover:text-white'
    : 'text-stone-700 hover:bg-stone-900/6 hover:text-stone-950';

  const activeControl = isDark
    ? 'bg-amber-200/18 text-amber-100 ring-1 ring-amber-200/30'
    : 'bg-[#1F3A2B] text-[#FAF6EE]';

  return (
    <div
      className={`h-dvh w-screen overflow-hidden flex flex-col justify-between transition-colors duration-700 ${backdropClass}`}
    >
      {/* Top Bar: Clean 3-Zone Editorial Header */}
      <header className="w-full max-w-[1360px] mx-auto px-5 sm:px-8 pt-4 pb-2 flex items-center justify-between gap-6 shrink-0 z-30">
        {/* Zone 1: Brand Title */}
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0">
          圣诞奇境
        </h1>

        {/* Zone 2: Quiet Unboxed Discovery Metadata */}
        <div
          className={`hidden md:flex items-center gap-2 text-xs tracking-wide ${subtleTextClass}`}
        >
          <span>移动光标感受景深</span>
          <span aria-hidden="true">·</span>
          <span>点击画中角色与饰物互动</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums font-medium">
            已探索 {discovered.size} / {TOTAL_HOTSPOTS}
          </span>
        </div>

        {/* Zone 3: Single Primary Action */}
        <button
          type="button"
          onClick={handleCelebrate}
          className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 cursor-pointer ${
            isDark
              ? 'bg-[#B33934] hover:bg-[#C6433E] text-amber-50'
              : 'bg-[#9E2A2B] hover:bg-[#872223] text-[#FDF9F2]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>圣诞祝福</span>
        </button>
      </header>

      {/* Center Stage: Dominant Live 2D Interactive Watercolor Frame */}
      <main className="relative flex-1 min-h-0 w-full px-4 sm:px-8 py-2 flex items-center justify-center">
        <Live2DCanvas
          mood={mood}
          snowLevel={snowLevel}
          showHotspots={showHotspots}
          livelyMotion={livelyMotion}
          musicPlaying={musicPlaying}
          muted={muted}
          celebrationTrigger={celebrationCount}
          discovered={discovered}
          onInteract={handleInteract}
        />

        {/* Non-blocking Interactive Blessing Toast */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl transition-all duration-300 ${
            blessing
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-3'
          }`}
        >
          {blessing && (
            <div
              onClick={() => setBlessing(null)}
              className={`pointer-events-auto cursor-pointer rounded-xl px-5 py-3 backdrop-blur-md border shadow-xl transition-colors ${
                blessing.isFinale
                  ? 'bg-[#8F2426]/92 border-amber-300/45 text-amber-50'
                  : 'bg-stone-950/82 border-amber-200/20 text-amber-50'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-sm sm:text-base font-semibold text-amber-200 tracking-wide">
                  {blessing.titleZh}
                </span>
                <span className="font-display text-xs italic text-amber-100/65 truncate">
                  {blessing.titleEn}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-amber-50/95">
                {blessing.textZh}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-amber-100/65">
                {blessing.textEn}
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Interactive Scene Control Dock */}
      <footer className="w-full px-4 sm:px-8 pb-4 pt-2 flex items-center justify-center shrink-0 z-30">
        <div
          className={`flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-xl border backdrop-blur-md overflow-x-auto max-w-full shadow-sm ${surfaceBarClass}`}
        >
          {/* Lighting Mood Segmented Control */}
          <div
            className={`flex items-center gap-0.5 p-0.5 rounded-lg ${
              isDark ? 'bg-white/6' : 'bg-stone-900/5'
            }`}
            role="group"
            aria-label="场景光影模式"
          >
            <button
              type="button"
              onClick={() => setMood('daylight')}
              className={`${controlButtonBase} h-9 px-2.5 ${
                mood === 'daylight' ? activeControl : inactiveControl
              }`}
              aria-pressed={mood === 'daylight'}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>晨光</span>
            </button>
            <button
              type="button"
              onClick={() => setMood('hearth')}
              className={`${controlButtonBase} h-9 px-2.5 ${
                mood === 'hearth' ? activeControl : inactiveControl
              }`}
              aria-pressed={mood === 'hearth'}
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>暖炉</span>
            </button>
            <button
              type="button"
              onClick={() => setMood('starlit')}
              className={`${controlButtonBase} h-9 px-2.5 ${
                mood === 'starlit' ? activeControl : inactiveControl
              }`}
              aria-pressed={mood === 'starlit'}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>星夜</span>
            </button>
          </div>

          <div
            className={`w-px h-5 shrink-0 ${
              isDark ? 'bg-amber-100/15' : 'bg-stone-900/10'
            }`}
            aria-hidden="true"
          />

          {/* Snowfall Intensity */}
          <button
            type="button"
            onClick={cycleSnow}
            className={`${controlButtonBase} ${inactiveControl}`}
            title="切换降雪强度"
          >
            <CloudSnow className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{snowLabel}</span>
          </button>

          {/* Music Box */}
          <button
            type="button"
            onClick={() => {
              if (muted && !musicPlaying) setMuted(false);
              setMusicPlaying((v) => !v);
            }}
            className={`${controlButtonBase} ${
              musicPlaying ? activeControl : inactiveControl
            }`}
            aria-pressed={musicPlaying}
          >
            <Music className="w-3.5 h-3.5" aria-hidden="true" />
            <span>音乐盒</span>
          </button>

          {/* Sound Effects Mute */}
          <button
            type="button"
            onClick={() => setMuted((v) => !v)}
            className={`${controlButtonBase} ${inactiveControl}`}
            aria-pressed={muted}
            aria-label={muted ? '取消静音' : '静音'}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{muted ? '已静音' : '音效'}</span>
          </button>

          {/* Hotspots Discovery Guide */}
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`${controlButtonBase} ${
              showHotspots ? activeControl : inactiveControl
            }`}
            aria-pressed={showHotspots}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>探索点</span>
          </button>

          {/* Live 2D Motion Depth */}
          <button
            type="button"
            onClick={() => setLivelyMotion((v) => !v)}
            className={`${controlButtonBase} ${inactiveControl}`}
            aria-pressed={livelyMotion}
            title="切换动态幅度"
          >
            <Wind className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{livelyMotion ? '灵动' : '柔和'}</span>
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`${controlButtonBase} px-2.5 ${inactiveControl}`}
            aria-label={isFullscreen ? '退出全屏' : '全屏欣赏'}
            title={isFullscreen ? '退出全屏' : '全屏欣赏'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
