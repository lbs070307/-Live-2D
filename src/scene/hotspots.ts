export type HotspotId =
  | 'snowman'
  | 'nutcracker'
  | 'baubles'
  | 'bells'
  | 'gifts'
  | 'candycane'
  | 'gingerbread_man'
  | 'gingerbread_star'
  | 'gingerbread_house'
  | 'stocking'
  | 'banner';

export type LightingMood = 'daylight' | 'hearth' | 'starlit';
export type SnowLevel = 'gentle' | 'flurry' | 'blizzard';

export interface SceneHotspot {
  id: HotspotId;
  nameZh: string;
  nameEn: string;
  actionHintZh: string;
  /** Normalized UV center (0..1, top-left origin) */
  x: number;
  y: number;
  /** Elliptical hit-test radii in normalized UV space */
  rx: number;
  ry: number;
  /** Visual depth layer (0 = far background, 1 = foreground) for parallax projection */
  depth: number;
  blessings: { zh: string; en: string }[];
}

export interface BaubleSpec {
  id: number;
  x: number;
  y: number;
  pivotX: number;
  pivotY: number;
  radius: number;
  noteIndex: number;
  color: string;
}

export const BAUBLES: BaubleSpec[] = [
  {
    id: 0,
    x: 0.727,
    y: 0.546,
    pivotX: 0.727,
    pivotY: 0.455,
    radius: 0.044,
    noteIndex: 0,
    color: '#F5C96B',
  },
  {
    id: 1,
    x: 0.838,
    y: 0.506,
    pivotX: 0.838,
    pivotY: 0.392,
    radius: 0.042,
    noteIndex: 2,
    color: '#E07A47',
  },
  {
    id: 2,
    x: 0.794,
    y: 0.598,
    pivotX: 0.794,
    pivotY: 0.500,
    radius: 0.047,
    noteIndex: 4,
    color: '#D64545',
  },
  {
    id: 3,
    x: 0.875,
    y: 0.600,
    pivotX: 0.875,
    pivotY: 0.495,
    radius: 0.046,
    noteIndex: 5,
    color: '#3D8C5C',
  },
];

export const SCENE_HOTSPOTS: SceneHotspot[] = [
  {
    id: 'snowman',
    nameZh: '围巾雪人',
    nameEn: 'Winter Snowman',
    actionHintZh: '轻点打招呼',
    x: 0.222,
    y: 0.286,
    rx: 0.082,
    ry: 0.155,
    depth: 0.72,
    blessings: [
      { zh: '雪人朝你挥了挥手：愿你整个冬天都被温暖包围。', en: 'The snowman waves warmly — may your winter stay cozy and bright.' },
      { zh: '红围巾随风飘扬，捎来一场轻柔的初雪祝福。', en: 'A fluttering red scarf brings gentle wishes on the first snowfall.' },
      { zh: '雪人眨了眨眼：记得戴好围巾，迎接好心情！', en: 'A playful wink in the snow — keep warm and smile bright!' },
    ],
  },
  {
    id: 'nutcracker',
    nameZh: '胡桃夹子鼓手',
    nameEn: 'Nutcracker Drummer',
    actionHintZh: '敲响节拍军鼓',
    x: 0.785,
    y: 0.318,
    rx: 0.072,
    ry: 0.205,
    depth: 0.75,
    blessings: [
      { zh: '咚咚哒！胡桃夹子奏响圣诞进行曲，守护你的新年奇遇。', en: 'Rat-a-tat! The Nutcracker beats a festive march for the year ahead.' },
      { zh: '皇家小鼓节奏清脆，愿新岁步履铿锵、万事顺遂。', en: 'A crisp holiday drumroll wishing you bold steps and joyful days.' },
      { zh: '连续点击军鼓，可以和胡桃夹子合奏一段圣诞节拍！', en: 'Tap repeatedly to play a lively holiday cadence together.' },
    ],
  },
  {
    id: 'baubles',
    nameZh: '星雪玻璃彩球',
    nameEn: 'Glass Ornaments',
    actionHintZh: '轻拂或点击摇响',
    x: 0.808,
    y: 0.562,
    rx: 0.118,
    ry: 0.095,
    depth: 0.84,
    blessings: [
      { zh: '彩球在松枝间轻晃，折射出清脆的冬日星光音符。', en: 'Glass baubles sway gently, chiming with crystalline winter notes.' },
      { zh: '每一枚彩球都映着节日的灯火，愿好运常伴左右。', en: 'Every ornament catches a spark of holiday cheer and quiet wonder.' },
    ],
  },
  {
    id: 'bells',
    nameZh: '金色双铃铛',
    nameEn: 'Golden Jingle Bells',
    actionHintZh: '摇响圣诞铃声',
    x: 0.855,
    y: 0.768,
    rx: 0.068,
    ry: 0.095,
    depth: 0.9,
    blessings: [
      { zh: '叮叮当，叮叮当！金色铃声把满满的好消息送到门前。', en: 'Jingle, jingle! Golden bells ring out with glad tidings.' },
      { zh: '红丝带轻舞，清脆的铃音唤醒整座冬日童话屋。', en: 'Crimson ribbons flutter as bright chimes awaken the winter scene.' },
    ],
  },
  {
    id: 'gifts',
    nameZh: '圣诞礼物堆',
    nameEn: 'Holiday Gift Boxes',
    actionHintZh: '点开惊喜礼盒',
    x: 0.205,
    y: 0.548,
    rx: 0.128,
    ry: 0.155,
    depth: 0.88,
    blessings: [
      { zh: '礼盒轻颤，星光迸发——愿你拆开的每一天都是惊喜。', en: 'Ribbons tremble with stardust — may each day unfold like a gift.' },
      { zh: '肉桂与松果的香气漫开，藏着一份给 2026 的温柔祝愿。', en: 'Cinnamon and pine scent the air with warm wishes for 2026.' },
      { zh: '丝带结里藏着小小的魔法：平安、喜乐、顺心如愿。', en: 'Tied in every bow: peace, laughter, and unexpected delight.' },
    ],
  },
  {
    id: 'candycane',
    nameZh: '红白拐杖糖',
    nameEn: 'Peppermint Candy Cane',
    actionHintZh: '点亮薄荷甜意',
    x: 0.305,
    y: 0.798,
    rx: 0.048,
    ry: 0.105,
    depth: 0.92,
    blessings: [
      { zh: '清甜的薄荷拐杖糖转了个圈，为冬夜添上一抹甜蜜。', en: 'A peppermint twirl adds crisp sweetness to the snowy night.' },
    ],
  },
  {
    id: 'gingerbread_man',
    nameZh: '姜饼人',
    nameEn: 'Gingerbread Man',
    actionHintZh: '逗它跳一跳',
    x: 0.415,
    y: 0.778,
    rx: 0.062,
    ry: 0.105,
    depth: 0.92,
    blessings: [
      { zh: '刚出炉的姜饼人开心一跃，红领结晃出甜甜的姜糖香。', en: 'Fresh from the oven, the gingerbread man hops with spiced cheer.' },
      { zh: '姜饼人朝你笑得灿烂：别忘了犒劳辛苦了一年的自己！', en: 'A warm grin from the gingerbread man — treat yourself this season!' },
    ],
  },
  {
    id: 'gingerbread_star',
    nameZh: '雪花星饼干',
    nameEn: 'Snowflake Star Cookie',
    actionHintZh: '点亮许愿星',
    x: 0.517,
    y: 0.778,
    rx: 0.052,
    ry: 0.082,
    depth: 0.9,
    blessings: [
      { zh: '糖霜星光熠熠闪烁，替你把心愿寄往新年的星河。', en: 'Frosted starlight shimmers, carrying your wishes into the new year.' },
    ],
  },
  {
    id: 'gingerbread_house',
    nameZh: '暖灯姜饼屋',
    nameEn: 'Gingerbread Cottage',
    actionHintZh: '点亮壁炉暖灯',
    x: 0.632,
    y: 0.774,
    rx: 0.064,
    ry: 0.105,
    depth: 0.9,
    blessings: [
      { zh: '姜饼屋的小窗亮起橘黄烛光，烟囱袅袅升起暖意。', en: 'Candlelight glows behind frosted windows as cozy chimney wisps rise.' },
      { zh: '窗外雪落无声，屋内炉火正暖，祝你岁岁长安。', en: 'Snow falls softly outside while a gentle hearth warms the night.' },
    ],
  },
  {
    id: 'stocking',
    nameZh: '针织圣诞袜',
    nameEn: 'Knitted Stocking',
    actionHintZh: '晃一晃圣诞袜',
    x: 0.742,
    y: 0.796,
    rx: 0.060,
    ry: 0.118,
    depth: 0.92,
    blessings: [
      { zh: '毛线圣诞袜鼓鼓囊囊，里面已经塞满了新一年的小确幸！', en: 'The knitted stocking bounces — brimming with cozy surprises for the year.' },
    ],
  },
  {
    id: 'banner',
    nameZh: '圣诞祝福徽章',
    nameEn: 'Merry Christmas Emblem',
    actionHintZh: '开启全场景圣诞魔法',
    x: 0.498,
    y: 0.212,
    rx: 0.185,
    ry: 0.112,
    depth: 0.66,
    blessings: [
      { zh: '圣诞快乐！全场冬日精灵与彩灯一起为你绽放祝福。', en: 'Merry Christmas! The entire winter scene comes alive in celebration.' },
      { zh: '愿喜乐、安宁与幸福，伴你迈入崭新的 2026！', en: 'Wishing you joy, peace, and happiness into a radiant 2026!' },
    ],
  },
];

/**
 * Projects a base texture UV into screen-space UV accounting for the current 2.5D parallax offset.
 * Matches the vertex shader's depth parallax displacement so hit-testing and 2D overlays stay pixel-locked.
 */
export function projectParallaxUV(
  u: number,
  v: number,
  depth: number,
  lookX: number,
  lookY: number,
  parallaxStrength: number
): { x: number; y: number } {
  const shift = (depth - 0.35) * parallaxStrength;
  return {
    x: u + lookX * shift,
    y: v + lookY * shift,
  };
}

/**
 * Finds the nearest hotspot at a pointer's normalized canvas UV coordinates.
 */
export function hitTestHotspot(
  pointerU: number,
  pointerV: number,
  lookX: number,
  lookY: number,
  parallaxStrength: number
): { hotspot: SceneHotspot; baubleIndex: number | null } | null {
  // Check individual baubles first for crisp per-ornament interaction
  for (let i = 0; i < BAUBLES.length; i++) {
    const b = BAUBLES[i];
    const p = projectParallaxUV(b.x, b.y, 0.84, lookX, lookY, parallaxStrength);
    const dx = (pointerU - p.x) / (b.radius * 1.18);
    const dy = (pointerV - p.y) / (b.radius * 1.48);
    if (dx * dx + dy * dy <= 1) {
      const hotspot = SCENE_HOTSPOTS.find((h) => h.id === 'baubles')!;
      return { hotspot, baubleIndex: i };
    }
  }

  let best: SceneHotspot | null = null;
  let bestScore = Infinity;

  for (const h of SCENE_HOTSPOTS) {
    const p = projectParallaxUV(h.x, h.y, h.depth, lookX, lookY, parallaxStrength);
    const dx = (pointerU - p.x) / h.rx;
    const dy = (pointerV - p.y) / h.ry;
    const distSq = dx * dx + dy * dy;
    if (distSq <= 1 && distSq < bestScore) {
      bestScore = distSq;
      best = h;
    }
  }

  return best ? { hotspot: best, baubleIndex: null } : null;
}
