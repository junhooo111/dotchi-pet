/**
 * 프로필 "파티" 카드: 내가 잘 키운 동물 여러 마리(최대 20)가 한 마당에서 같이 사는 움직이는 SVG.
 *
 * 한 마리 카드(card.ts)와 같은 원리다 — GitHub README 에 <img> 로 걸면 CSS 애니메이션만으로 재생된다(자바스크립트 없음).
 * 다른 점: 펫이 작아지고(PET_SCALE), 마리마다 자기 하루를 따로 산다. 하루 = 걷기·고유 행동·밥·낮잠·놀이·쉬기를 섞은 시간표이고,
 * 마리마다 시드(순서·종)로 다르게 짜여서 같은 종이 여러 마리여도 같이 움직이지 않는다. 시간표는 처음 자리로 돌아오며 끝나서 끊김 없이 반복된다.
 * 마당에는 밥그릇·잠자리·공이 있고, 먹기·자기·놀기는 그 곁에서 한다.
 *
 * 순수 함수라서 시계·파일·화면 없이 테스트한다. 글자는 영문 대문자·숫자만 쓴다(card.ts 와 같은 이유).
 */
import { clampSize } from './card-size.js';
import { levelOf, levelTier, stageOf, type PetState, type Stage } from './pet.js';
import { getSpecies, spriteSet, type PetStyle, type SpeciesId } from './species.js';
import type { FrameName } from './art/frames.js';
import { signaturesOf } from './signatures.js';
import { signaturePlan, type Beat, type SigFx } from './card-signature.js';
import { AQUATIC, POND, WATER_COLORS, partyArt, rng } from './card-party-art.js';
import { CELL, DEFAULT_BACKGROUND, rect, spriteRects, type CardBackground } from './card-scenes.js';

/** 한 카드에 올릴 수 있는 최대 마리 수 */
export { SIZE_MAX, SIZE_MIN, clampSize } from './card-size.js';
export const PARTY_MAX = 20;

export const PARTY_W = 600;
export const PARTY_H = 300;
const ARENA_H = 250; // 마당(아래 정보줄 위)
const GROUND_TOP = 100; // 하늘과 땅의 경계
const FEET_MIN = 134; // 발이 닿는 줄의 범위
const FEET_MAX = 236;
const PET_SCALE = 0.75; // 앱의 32px 펫을 24px 로 줄여 그린다
const SPEED = 26; // 걷는 속도(px/초)

export interface PartyPet {
  pet: PetState;
  style: PetStyle;
  name?: string;
  stage?: Stage;
  /** 크기 배율(기본 1 = 24px). SIZE_MIN~SIZE_MAX 안으로 맞춘다 */
  size?: number;
}

export interface PartyInput {
  pets: readonly PartyPet[];
  background?: CardBackground;
}

const COLORS = {
  line: '#6d28d9',
  accent: '#ffd166',
  mute: '#9aa0c8',
  chip: '#2b2f55',
  white: '#e8eaff',
  violet: '#a78bfa',
};

/** 하늘색(그림 뒤 바탕): 배경 그림이 덮기 전에 비는 틈이 없게 한다 */
const SKY: Record<CardBackground, string> = { night: '#232640', city: '#3a4666', christmas: '#1d2b4d', forest: '#7ec8ee' };

type Pt = readonly [number, number];

/** 문자열 → 32비트 시드 */
function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 16777619);
  return h >>> 0;
}

// ---- 마당의 자리: 먹고·자고·노는 곳. 펫의 "발 가운데" 좌표(x, 발 높이 y) ----
const FOOD: readonly Pt[] = [
  [455, 196],
  [505, 196],
];
const BED: Pt = [92, 190];
const TOY: Pt = [292, 204];

/** 원근: 마당 안쪽(위, FEET_MIN)은 멀어서 작고 바깥쪽(아래, FEET_MAX)은 가까워 크다. 발 높이(y)에 따라 선형으로 변한다. */
const DEPTH_FAR = 0.62;
const DEPTH_NEAR = 1.3;
const depth = (y: number): number => DEPTH_FAR + ((Math.min(FEET_MAX, Math.max(FEET_MIN, y)) - FEET_MIN) / (FEET_MAX - FEET_MIN)) * (DEPTH_NEAR - DEPTH_FAR);
/** 이름표 크기: 멀리 있어도 읽히게 펫보다 변화가 작다(0.8~1) */
const tagDepth = (y: number): number => 0.8 + ((depth(y) - DEPTH_FAR) / (DEPTH_NEAR - DEPTH_FAR)) * 0.2;

const clampFeet = (p: Pt): Pt => [Math.min(PARTY_W - 22, Math.max(22, p[0])), Math.min(FEET_MAX, Math.max(FEET_MIN, p[1]))];

/** 땅 동물은 연못 안으로 들어가지 않는다: 연못(여유 포함) 안이면 아래쪽 물가로 밀어낸다 */
const landFeet = (p: Pt): Pt => {
  const q = clampFeet(p);
  const nx = (q[0] - POND.cx) / (POND.rx + 12);
  const ny = (q[1] - POND.cy) / (POND.ry + 10);
  return nx * nx + ny * ny < 1 ? clampFeet([q[0], POND.cy + POND.ry + 12]) : q;
};
/** 물 동물은 연못 안쪽(가장자리에서 조금 안)에만 있는다 */
const pondFeet = (p: Pt): Pt => [Math.min(POND.cx + POND.rx * 0.74, Math.max(POND.cx - POND.rx * 0.74, p[0])), Math.min(POND.cy + POND.ry * 0.55, Math.max(POND.cy - POND.ry * 0.5, p[1]))];

type Pose = 'idle' | 'sit' | 'sleep' | 'eat' | 'play';

/** 한 마리의 하루를 이루는 한 토막 */
type Seg = { k: 'walk'; from: Pt; to: Pt; sec: number } | { k: 'stay'; pose: Pose; at: Pt; sec: number; flip: boolean } | { k: 'sig'; i: number; at: Pt; dir: 1 | -1; sec: number };

const POSE_FRAMES: Record<Pose, readonly FrameName[]> = {
  idle: ['idleA', 'idleB'],
  sit: ['sitA', 'sitB'],
  sleep: ['sleepA', 'sleepB'],
  eat: ['eatA', 'eatB'],
  play: ['happyA', 'happyB'],
};
const POSE_PERIOD: Record<Pose, number> = {
  idle: 1.2,
  sit: 1.2,
  sleep: 2.4,
  eat: 0.6,
  play: 0.5,
};

const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

interface Day {
  segs: Seg[];
  loop: number;
  start: Pt;
}

/**
 * 한 마리의 하루: 고유 행동·밥·낮잠·놀이를 섞은 순서로 돌아다니고 처음 자리로 돌아온다.
 * 종(sigCount)에 고유 행동이 없으면 그 칸은 쉬기로 바꾼다.
 */
function planDay(seed: number, sigCount: number, sigSecs: readonly number[]): Day {
  const r = rng(seed);
  const pick = (a: number, b: number): number => a + r() * (b - a);
  const start = landFeet([pick(30, PARTY_W - 30), pick(FEET_MIN, FEET_MAX)]);
  const segs: Seg[] = [];
  let at: Pt = start;
  const go = (to: Pt): void => {
    const target = landFeet(to);
    const d = dist(at, target);
    if (d > 3) segs.push({ k: 'walk', from: at, to: target, sec: d / (SPEED * depth((at[1] + target[1]) / 2)) });
    at = d > 3 ? target : at;
  };
  const jitter = (c: Pt, rx: number, ry: number): Pt => [c[0] + pick(-rx, rx), c[1] + pick(-ry, ry)];

  const todo = ['sig', 'eat', 'sleep', 'play', ...(r() < 0.6 ? ['sit'] : []), ...(r() < 0.5 ? ['wander'] : [])];
  for (let i = todo.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [todo[i], todo[j]] = [todo[j] as string, todo[i] as string];
  }
  let sigIdx = Math.floor(r() * 3);
  for (const what of todo) {
    if (what === 'eat') {
      go(jitter(FOOD[Math.floor(r() * FOOD.length)] as Pt, 20, 6));
      segs.push({ k: 'stay', pose: 'eat', at, sec: pick(4, 6), flip: false });
    } else if (what === 'sleep') {
      go(jitter(BED, 38, 6));
      segs.push({
        k: 'stay',
        pose: 'sleep',
        at,
        sec: pick(9, 14),
        flip: r() < 0.5,
      });
    } else if (what === 'play') {
      go(jitter(TOY, 22, 6));
      segs.push({
        k: 'stay',
        pose: 'play',
        at,
        sec: pick(4, 6),
        flip: at[0] > TOY[0],
      });
    } else if (what === 'sit') {
      go(jitter([pick(60, PARTY_W - 60), pick(FEET_MIN, FEET_MAX)], 0, 0));
      segs.push({
        k: 'stay',
        pose: 'sit',
        at,
        sec: pick(3, 5),
        flip: r() < 0.5,
      });
    } else if (what === 'wander') {
      go([pick(30, PARTY_W - 30), pick(FEET_MIN, FEET_MAX)]);
    } else if (sigCount > 0) {
      // 고유 행동은 화면 가운데를 보고 한다(미끄러지거나 뛰어 나가도 마당 밖으로 안 나가게)
      go([pick(70, PARTY_W - 70), pick(FEET_MIN, FEET_MAX)]);
      const i = sigIdx++ % sigCount;
      segs.push({
        k: 'sig',
        i,
        at,
        dir: at[0] < PARTY_W / 2 ? 1 : -1,
        sec: sigSecs[i] ?? 3,
      });
    } else {
      segs.push({ k: 'stay', pose: 'idle', at, sec: 2, flip: r() < 0.5 });
    }
  }
  go(start);
  segs.push({
    k: 'stay',
    pose: 'idle',
    at: start,
    sec: pick(1.5, 3),
    flip: r() < 0.5,
  });
  const loop = segs.reduce((s, g) => s + g.sec, 0);
  return { segs, loop, start };
}

/** 물에 사는 동물의 하루: 연못 안을 헤엄쳐 다니다 고유 행동을 하고, 물 위에 떠서 자고 논다(밥·잠자리 대신) */
function planSwim(seed: number, sigCount: number, sigSecs: readonly number[]): Day {
  const r = rng(seed);
  const pick = (a: number, b: number): number => a + r() * (b - a);
  const spot = (): Pt => pondFeet([pick(POND.cx - POND.rx, POND.cx + POND.rx), pick(POND.cy - POND.ry, POND.cy + POND.ry)]);
  const start = spot();
  const segs: Seg[] = [];
  let at: Pt = start;
  const go = (to: Pt): void => {
    const target = pondFeet(to);
    const d = dist(at, target);
    if (d > 3) segs.push({ k: 'walk', from: at, to: target, sec: d / (SPEED * 0.8 * depth((at[1] + target[1]) / 2)) });
    at = d > 3 ? target : at;
  };
  const todo = ['swim', 'sig', 'swim', 'float', 'swim', 'play', 'swim'];
  for (let i = todo.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(r() * i);
    [todo[i], todo[j]] = [todo[j] as string, todo[i] as string];
  }
  let sigIdx = Math.floor(r() * 3);
  for (const what of todo) {
    go(spot());
    if (what === 'float') segs.push({ k: 'stay', pose: 'sleep', at, sec: pick(6, 10), flip: r() < 0.5 });
    else if (what === 'play') segs.push({ k: 'stay', pose: 'play', at, sec: pick(3, 5), flip: at[0] > POND.cx });
    else if (what === 'sig' && sigCount > 0) {
      const i = sigIdx++ % sigCount;
      segs.push({ k: 'sig', i, at, dir: at[0] < POND.cx ? 1 : -1, sec: sigSecs[i] ?? 3 });
    } else if (what === 'sig') segs.push({ k: 'stay', pose: 'idle', at, sec: 2, flip: r() < 0.5 });
  }
  go(start);
  segs.push({ k: 'stay', pose: 'idle', at: start, sec: pick(1.5, 3), flip: r() < 0.5 });
  return { segs, loop: segs.reduce((s, g) => s + g.sec, 0), start };
}

const r3 = (n: number): number => Math.round(n * 1000) / 1000;
const pct = (n: number): string => `${r3(n)}%`;
const EPS = 0.002; // 한 번에 바뀌는 칸 사이의 틈(% 단위)

/** 여러 구간에서만 보이는 keyframes */
function visibleIntervals(name: string, raw: readonly [number, number][], loop: number): string {
  // 맞닿은 구간은 하나로 합친다(틈 없이 이어 보이게, 퍼센트가 거꾸로 가지 않게)
  const ivs: [number, number][] = [];
  for (const [a, b] of [...raw].sort((x, y) => x[0] - y[0])) {
    const prev = ivs[ivs.length - 1];
    if (prev && a - prev[1] <= (loop * EPS * 2) / 100) prev[1] = Math.max(prev[1], b);
    else ivs.push([a, b]);
  }
  const out: string[] = [];
  const first = ivs[0] as [number, number];
  out.push(`0%{opacity:${first[0] <= 0.002 ? 1 : 0}}`);
  for (const [a, b] of ivs) {
    const from = (a / loop) * 100;
    const to = (b / loop) * 100;
    if (a > 0.002) out.push(`${pct(from - EPS)}{opacity:0}`, `${pct(from)}{opacity:1}`);
    if (b < loop - 0.002) out.push(`${pct(to)}{opacity:1}`, `${pct(to + EPS)}{opacity:0}`);
  }
  const last = ivs[ivs.length - 1] as [number, number];
  out.push(`100%{opacity:${last[1] >= loop - 0.002 ? 1 : 0}}`);
  return `@keyframes ${name}{${out.join('')}}`;
}

/** 시각마다 위치가 정해진 keyframes. 같은 시각에 위치가 바뀌는(순간 이동) 곳은 틈을 둔다. */
function trackKeys(name: string, keys: readonly { t: number; p: Pt }[], loop: number, at: (p: Pt) => string): string {
  const out = keys.map((k) => `${pct(Math.min(100, (k.t / loop) * 100))}{transform:${at(k.p)}}`);
  return `@keyframes ${name}{${out.join('')}}`;
}

// ---- 곁에 붙는 효과(card.ts 의 fxArt 와 같은 그림, 마당에서는 자주 쓰는 것만) ----
const spark = (x: number, y: number, c: string, cls: string): string => `<g class="${cls}">${rect(x, y - 2, 1, 5, c)}${rect(x - 2, y, 5, 1, c)}</g>`;
function fxArt(fx: SigFx): string {
  switch (fx) {
    case 'berry':
      return `<g class="fxb">${rect(27, 17, 3, 3, '#e05a6a')}${rect(28, 16, 1, 1, '#6bd36b')}</g>`;
    case 'leaf':
      return `<g class="fxb">${rect(27, 17, 4, 2, '#6bd36b')}${rect(28, 16, 2, 1, '#3fa05a')}</g>`;
    case 'notes':
      return `<g class="fxup">${rect(24, -2, 1, 6, '#ffd166')}${rect(22, 3, 3, 2, '#ffd166')}${rect(24, -2, 3, 1, '#ffd166')}</g>`;
    case 'dust':
      return `<g class="fxdust">${rect(-4, 29, 2, 2, '#9aa0c8')}${rect(-9, 27, 2, 2, '#9aa0c8')}</g>`;
    case 'fire':
      return `<g class="fxf">${rect(30, 10, 5, 4, '#ffe066')}${rect(35, 9, 5, 5, '#ffb02e')}${rect(40, 8, 5, 6, '#ff7a2a')}</g>`;
    case 'bolt':
    case 'storm':
      return `<g class="tw1"><path d="M34 -14 L30 -2 L36 -2 L31 14 L35 14 L28 30" fill="none" stroke="#7fd0ff" stroke-width="2.4"/></g>`;
    case 'wave':
    case 'waves':
    case 'splash':
      return `<g class="wv">${rect(-6, 30, 44, 3, '#2c5f8f')}${rect(2, 30, 9, 1, '#9fd0ff')}</g>`;
    case 'bubbles':
      return `<g class="fxup">${[
        [4, 20, '#ff9fd0'],
        [27, 16, '#9fe8ff'],
        [14, 8, '#ffe9a0'],
      ]
        .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="none" stroke="${c}" stroke-width="1.2"/>`)
        .join('')}</g>`;
    default:
      return spark(3, 6, '#ffd166', 'tw1') + spark(29, 3, '#fff6c0', 'tw2');
  }
}

const SHARED_CSS = [
  ...[0, 1, 2, 3].map((i) => `.wk${i}{animation:on4 0.6s step-end infinite;animation-delay:${(i * 0.15).toFixed(2)}s}`),
  '@keyframes on4{0%{opacity:1}25%{opacity:0}100%{opacity:0}}',
  '@keyframes on2{0%{opacity:1}50%{opacity:0}100%{opacity:0}}',
  '.wrip{transform-box:fill-box;transform-origin:center;animation:wrip 2.2s ease-out infinite}.wrip2{animation-delay:-1.1s}@keyframes wrip{0%{opacity:.8;transform:scale(.7)}100%{opacity:0;transform:scale(1.5)}}.zz{animation:zfloat 2.4s ease-in-out infinite}.zz2{animation-delay:1.2s}',
  '@keyframes zfloat{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(7px,-14px)}}',
  '.tw1{animation:tw 2.4s step-end infinite}.tw2{animation:tw 3.1s step-end infinite}@keyframes tw{0%{opacity:1}50%{opacity:.25}100%{opacity:1}}',
  '.fxup{animation:fxup 1.5s ease-out infinite}@keyframes fxup{0%{opacity:0;transform:translate(0,6px)}30%{opacity:1}100%{opacity:0;transform:translate(0,-8px)}}',
  '.fxf{animation:on2 0.3s step-end infinite}.fxb{animation:on2 0.4s step-end infinite}',
  '.fxdust{animation:fxdust 0.8s ease-out infinite}@keyframes fxdust{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-6px,-3px)}}',
  '.wv{animation:wv 1.2s step-end infinite}@keyframes wv{0%{transform:translate(0,0)}50%{transform:translate(2px,0)}}',
  '.shk{animation:shk .16s step-end infinite}@keyframes shk{0%{transform:translate(-1px,0)}50%{transform:translate(1px,0)}}',
  '.bob{animation:bob 0.5s ease-in-out infinite}@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-3px)}}',
  '.ball{animation:ballb 1.1s ease-in-out infinite}@keyframes ballb{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-7px)}}',
  '.steam{animation:fxup 2s ease-out infinite}',
  // 이름표 반짝임: 빛이 훑고 지나가는 시간은 등급이 높을수록 짧다. 후광은 숨 쉬듯 밝아진다
  '.shn{animation:shn 4s linear infinite}.shn3{animation-duration:3s}.shn4{animation-duration:2.2s}.shn5{animation-duration:1.5s}',
  '@keyframes shn{0%{transform:translate(0,0)}55%{transform:translate(70px,0)}100%{transform:translate(70px,0)}}',
  '.pg{animation:pg 1.8s ease-in-out infinite}@keyframes pg{0%,100%{opacity:.35}50%{opacity:1}}',
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}.still{opacity:1!important}}',
].join('');

/** 물에 잠긴 모습: 몸 아래쪽을 물빛으로 살짝 덮고, 몸 둘레로 물결 고리가 번진다(그림 칸 좌표, 발 가운데 아래) */
function waterFront(pet: number, bg: CardBackground): string {
  const [shallow, deep] = WATER_COLORS[bg];
  const cx = pet / 2;
  const fy = pet * (31 / 32);
  return (
    `<ellipse cx="${r3(cx)}" cy="${r3(fy - pet * 0.1)}" rx="${r3(pet * 0.5)}" ry="${r3(pet * 0.2)}" fill="${shallow}" fill-opacity=".62"/>` +
    `<ellipse cx="${r3(cx)}" cy="${r3(fy - pet * 0.04)}" rx="${r3(pet * 0.5)}" ry="${r3(pet * 0.12)}" fill="${deep}" fill-opacity=".45"/>` +
    `<ellipse class="wrip" cx="${r3(cx)}" cy="${r3(fy - pet * 0.06)}" rx="${r3(pet * 0.5)}" ry="${r3(pet * 0.16)}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width=".8"/>` +
    `<ellipse class="wrip wrip2" cx="${r3(cx)}" cy="${r3(fy - pet * 0.06)}" rx="${r3(pet * 0.5)}" ry="${r3(pet * 0.16)}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width=".8"/>`
  );
}

/** 글자 폭 어림값(px): 영문·숫자는 폭 0.6em, 한글 등 넓은 글자는 1em */
const textW = (s: string, size: number): number => Array.from(s).reduce((sum, ch) => sum + ((ch.codePointAt(0) ?? 0) > 0x2e80 ? size : size * 0.6), 0);

/**
 * 머리 위 이름표: 등급 색 알약 안에 이름(지어 주지 않았으면 동물 이름), 그 위에 "LV12". 트랙 좌표(펫 그림 칸 왼쪽 위) 기준이고 가운데 정렬이다.
 * 등급이 오를수록 뱃지처럼 반짝인다: 새내기는 그대로, 숙련은 테두리, 베테랑은 빛이 훑고 지나가고, 달인은 빛이 더 빠르고 은은히 빛나며,
 * 명인은 거기에 반짝이 별이 붙고, 신화는 금빛 이중 테두리·강한 후광·별 셋이 붙는다. 움직임은 CSS 만 쓴다.
 * uid 는 빛이 알약 밖으로 나가지 않게 자르는 영역의 id(카드 안에서 겹치지 않게), animate 가 false 면 움직임 없는 그림(움직임 줄이기 설정용).
 */
function nameTag(level: number, label: string, uid: string, pet: number, animate = true): string {
  const tier = levelTier(level);
  const t = tier.tier;
  const w = Math.ceil(textW(label, 6)) + 6;
  const x = Math.round((pet - w) / 2);
  const delay = `animation-delay:-${((hash(uid) % 30) / 10).toFixed(1)}s`;
  let out = '';
  // 후광(달인부터): 알약 뒤에서 숨 쉬듯 밝아진다
  if (t >= 3) out += `<rect${animate ? ' class="pg"' : ''} x="${x - 2}" y="-11" width="${w + 4}" height="13" fill="${tier.color}" fill-opacity="${t >= 5 ? 0.55 : 0.35}" style="${delay}"/>`;
  out += rect(x, -9, w, 9, tier.color);
  // 테두리: 숙련은 연한 선, 베테랑 이상은 밝은 선, 신화는 금빛 이중 선
  if (t === 1) out += `<rect x="${x + 0.4}" y="-8.6" width="${w - 0.8}" height="8.2" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width=".8"/>`;
  if (t >= 2) out += `<rect x="${x + 0.4}" y="-8.6" width="${w - 0.8}" height="8.2" fill="none" stroke="#ffffff" stroke-opacity="${t >= 5 ? 0.9 : 0.65}" stroke-width=".8"/>`;
  if (t >= 5) out += `<rect x="${x - 1}" y="-10" width="${w + 2}" height="11" fill="none" stroke="#fff3b0" stroke-width=".8"/>`;
  out += `<text x="${pet / 2}" y="-2.2" text-anchor="middle" font-size="6" font-weight="700" fill="${tier.onColor}">${esc(label)}</text>`;
  // 훑고 지나가는 빛(베테랑부터): 높은 등급일수록 더 자주
  if (t >= 2 && animate) {
    const cid = `tc${uid}`;
    out += `<clipPath id="${cid}"><rect x="${x}" y="-9" width="${w}" height="9"/></clipPath><g clip-path="url(#${cid})"><g class="shn shn${t}" style="${delay}"><polygon points="${x - 10},0 ${x - 4},-9 ${x + 1},-9 ${x - 5},0" fill="#ffffff" fill-opacity="${t >= 4 ? 0.85 : 0.6}"/></g></g>`;
  }
  // 반짝이 별(명인부터)
  if (t >= 4) out += `<g${animate ? ' class="tw1"' : ''}>${rect(x - 3, -7, 1, 4, '#fff6c0')}${rect(x - 4.5, -5.5, 4, 1, '#fff6c0')}</g>`;
  if (t >= 5)
    out += `<g${animate ? ' class="tw2"' : ''}>${rect(x + w + 2, -8, 1, 4, '#fff6c0')}${rect(x + w + 0.5, -6.5, 4, 1, '#fff6c0')}</g><g${animate ? ' class="tw1"' : ''}>${rect(x + w / 2 - 0.5, -14, 1, 3, '#ffffff')}${rect(x + w / 2 - 1.5, -13, 3, 1, '#ffffff')}</g>`;
  const lvColor = t >= 5 ? '#ffe27a' : '#fff';
  const lv = `<text x="${pet / 2}" y="${t >= 5 ? -14.5 : -11.5}" text-anchor="middle" font-size="6.5" font-weight="700" fill="${lvColor}" stroke="#000" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">LV${level}</text>`;
  return out + lv;
}

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 잠자리(러그 + 베개) 색: 배경 분위기에 맞춘다 */
const BED_COLORS: Record<CardBackground, [string, string, string]> = {
  night: ['#4b2f6e', '#7d55a0', '#e8eaff'],
  city: ['#3a4a6e', '#5f78a8', '#e8eaff'],
  christmas: ['#9c2a34', '#d9433f', '#ffffff'],
  forest: ['#7a5a34', '#a8814a', '#f3ead8'],
};

/** 마당 바탕: 배경 그림(card-party-art) 위에 밥그릇·잠자리·공을 얹는다. 그림이 쓰는 CSS 는 css 로 넘긴다. */
function arenaArt(bg: CardBackground, css: string[]): string {
  const art = partyArt(bg);
  css.push(art.css);
  // 밥그릇(두 개): 그릇 + 담긴 먹이
  const bowls = FOOD.map(
    ([x, y]) =>
      `<ellipse cx="${x}" cy="${y + 1}" rx="14" ry="3" fill="#000" fill-opacity=".22"/>` +
      rect(x - 11, y - 8, 22, 8, '#b9753a') +
      rect(x - 11, y - 3, 22, 3, '#9a5e2c') +
      rect(x - 12, y - 10, 24, 3, '#e6b070') +
      rect(x - 8, y - 14, 4, 4, '#e05a6a') +
      rect(x - 3, y - 15, 4, 5, '#f2a93a') +
      rect(x + 2, y - 14, 5, 4, '#6bd36b'),
  ).join('');
  const [bedDark, bedMid, pillow] = BED_COLORS[bg];
  // 잠자리: 그림자·러그·베개
  const bed =
    `<ellipse cx="${BED[0]}" cy="${BED[1] + 12}" rx="58" ry="4" fill="#000" fill-opacity=".2"/>` +
    rect(BED[0] - 52, BED[1] - 4, 104, 16, bedDark) +
    rect(BED[0] - 48, BED[1] - 2, 96, 12, bedMid) +
    rect(BED[0] - 48, BED[1] - 2, 96, 2, '#ffffff', ' fill-opacity=".18"') +
    rect(BED[0] - 44, BED[1] - 7, 22, 8, pillow) +
    rect(BED[0] + 22, BED[1] - 7, 22, 8, pillow) +
    rect(BED[0] - 44, BED[1] - 1, 22, 2, '#000', ' fill-opacity=".1"');
  // 공
  const ball = `<ellipse cx="${TOY[0]}" cy="${TOY[1] + 1}" rx="7" ry="2" fill="#000" fill-opacity=".22"/><g class="ball"><circle cx="${TOY[0]}" cy="${TOY[1] - 6}" r="6" fill="#ff6a6a"/><rect x="${TOY[0] - 6}" y="${TOY[1] - 7}" width="12" height="2" fill="#fff"/><circle cx="${TOY[0] - 2}" cy="${TOY[1] - 9}" r="1.4" fill="#fff" fill-opacity=".7"/></g>`;
  return art.svg + bed + bowls + ball;
}

export interface PartyStats {
  count: number;
  topLevel: number;
}

/** 카드에 나올 마리 수와 가장 높은 레벨 */
export function partyStats(pets: readonly PartyPet[]): PartyStats {
  const list = pets.slice(0, PARTY_MAX);
  return {
    count: list.length,
    topLevel: list.reduce((m, p) => Math.max(m, levelOf(p.pet.xp)), 0),
  };
}

export function renderPartyCard(input: PartyInput): string {
  const bg = input.background ?? DEFAULT_BACKGROUND;
  const list = input.pets.slice(0, PARTY_MAX);
  const css: string[] = [SHARED_CSS];
  const defs: string[] = [];
  const defKey = new Map<string, string>();
  const frameDefined = new Set<string>();
  const altDone = new Set<number>();
  const body: { y: number; svg: string }[] = [];
  const stills: string[] = [];
  const tags: string[] = [];

  /** 같은 종·단계·꾸밈이면 그림 정의를 나눠 쓴다 */
  const prefixOf = (p: PartyPet, stage: Stage): { id: string; set: ReturnType<typeof spriteSet> } => {
    const key = `${p.pet.speciesId}|${stage}|${JSON.stringify(p.style)}`;
    let id = defKey.get(key);
    if (!id) {
      id = `s${defKey.size}`;
      defKey.set(key, id);
    }
    return { id, set: spriteSet(p.pet.speciesId as SpeciesId, stage, p.style) };
  };
  const useFrame = (pre: { id: string; set: ReturnType<typeof spriteSet> }, n: FrameName): string => {
    const key = `${pre.id}_${n}`;
    if (!frameDefined.has(key)) {
      frameDefined.add(key);
      defs.push(`<g id="${key}">${spriteRects(pre.set.frames[n], pre.set.palette)}</g>`);
    }
    return key;
  };
  const altFrames = (pre: { id: string; set: ReturnType<typeof spriteSet> }, names: readonly FrameName[], period: number): string => {
    if (names.length === 1) return `<use href="#${useFrame(pre, names[0] as FrameName)}"/>`;
    const k = Math.round(period * 10);
    if (!altDone.has(k)) {
      altDone.add(k);
      css.push(`.a${k}_0{animation:on2 ${period}s step-end infinite}.a${k}_1{animation:on2 ${period}s step-end infinite;animation-delay:${(period / 2).toFixed(2)}s}`);
    }
    return names.map((n, i) => `<use class="a${k}_${i % 2}" href="#${useFrame(pre, n)}" opacity="0"/>`).join('');
  };
  const flipAttr = (flipped: boolean): string => (flipped ? ` transform="translate(${CELL},0) scale(-1,1)"` : '');

  list.forEach((p, idx) => {
    const stage = p.stage ?? stageOf(p.pet);
    const ps = PET_SCALE * clampSize(p.size);
    const PET = CELL * ps;
    const pre = prefixOf(p, stage);
    const sigs = signaturesOf(p.pet.speciesId as SpeciesId, stage);
    const plans = sigs.map((s) => signaturePlan(s, p.pet.speciesId));
    const swims = AQUATIC.has(p.pet.speciesId);
    const day = (swims ? planSwim : planDay)(
      hash(`${p.pet.speciesId}:${idx}:${Math.floor(p.pet.xp / 100)}`),
      plans.length,
      plans.map((q) => q.sec),
    );

    // 시간표 → 시각 붙이기. 고유 행동 뒤에는 밀려난 만큼 제자리로 걸어 돌아오는 토막을 끼운다.
    interface Timed {
      seg: Seg;
      t0: number;
      t1: number;
    }
    const timed: Timed[] = [];
    let t = 0;
    const put = (seg: Seg): void => {
      timed.push({ seg, t0: t, t1: t + seg.sec });
      t += seg.sec;
    };
    for (const seg of day.segs) {
      put(seg);
      if (seg.k === 'sig') {
        const plan = plans[seg.i] as (typeof plans)[number];
        const off = Math.max(...plan.beats.map((b) => Math.abs(b.move?.dx1 ?? 0))) * ps * depth(seg.at[1]) * seg.dir;
        if (Math.abs(off) > 2) {
          const from: Pt = (swims ? pondFeet : landFeet)([seg.at[0] + off, seg.at[1]]);
          put({
            k: 'walk',
            from,
            to: seg.at,
            sec: Math.abs(from[0] - seg.at[0]) / (SPEED * depth(seg.at[1])) + 0.01,
          });
        }
      }
    }
    const loop = Math.max(1, r3(t));

    // 트랙(위치): 걷는 동안은 이어서 움직이고, 머무는 동안은 그 자리에 있는다.
    const keys: { t: number; p: Pt }[] = [];
    const pushKey = (tt: number, feet: Pt): void => {
      const prev = keys[keys.length - 1];
      if (prev && prev.p[0] === feet[0] && prev.p[1] === feet[1] && prev.t === tt) return;
      keys.push({ t: tt, p: feet });
    };
    for (const { seg, t0, t1 } of timed) {
      if (seg.k === 'walk') {
        pushKey(t0 + (keys.length ? 0.001 : 0), seg.from);
        pushKey(t1, seg.to);
      } else {
        pushKey(t0 + (keys.length ? 0.001 : 0), seg.at);
        pushKey(t1, seg.at);
      }
    }
    const first = keys[0] as { t: number; p: Pt };
    if (first.t > 0) keys.unshift({ t: 0, p: first.p });
    const lastK = keys[keys.length - 1] as { t: number; p: Pt };
    if (lastK.t < loop) keys.push({ t: loop, p: lastK.p });
    // 몸은 발 위치로 옮기고 원근 배율만큼 키운다. 이름표는 같은 시각표를 따르되 머리 위 높이와 크기를 따로 계산한다.
    const bodyAt = (f: Pt): string => `translate(${r3(f[0])}px,${r3(f[1])}px) scale(${r3(depth(f[1]))})`;
    const tagAt = (f: Pt): string => `translate(${r3(f[0])}px,${r3(f[1] - PET * (31 / 32) * depth(f[1]))}px) scale(${r3(tagDepth(f[1]))})`;
    css.push(`.t${idx}{animation:t${idx}k ${r3(loop)}s linear infinite}`, trackKeys(`t${idx}k`, keys, loop, bodyAt));
    css.push(`.u${idx}{animation:u${idx}k ${r3(loop)}s linear infinite}`, trackKeys(`u${idx}k`, keys, loop, tagAt));

    // 자세(보이는 때): 같은 자세 여러 토막은 한 그룹에 구간을 모은다
    const ivs = new Map<string, [number, number][]>();
    const add = (key: string, a: number, b: number): void => {
      ivs.set(key, [...(ivs.get(key) ?? []), [a, b]]);
    };
    const poseBody = new Map<string, string>();
    const sigGroups: string[] = [];
    for (const { seg, t0, t1 } of timed) {
      if (seg.k === 'walk') {
        const flip = seg.to[0] < seg.from[0];
        const key = `w${flip ? 1 : 0}`;
        add(key, t0, t1);
        if (!poseBody.has(key)) poseBody.set(key, `<g${flipAttr(flip)}>${[0, 1, 2, 3].map((i) => `<use class="wk${i}" href="#${useFrame(pre, `walk${i + 1}` as FrameName)}" opacity="0"/>`).join('')}</g>`);
      } else if (seg.k === 'stay') {
        const key = `${seg.pose}${seg.flip ? 1 : 0}`;
        add(key, t0, t1);
        if (!poseBody.has(key)) {
          const zs =
            seg.pose === 'sleep'
              ? `<text class="zz" x="${CELL - 6}" y="12" font-size="9" font-weight="700" fill="${COLORS.violet}">Z</text><text class="zz zz2" x="${CELL}" y="4" font-size="7" font-weight="700" fill="${COLORS.violet}">z</text>`
              : '';
          const fx = seg.pose === 'eat' ? fxArt('berry') : '';
          const inner = `<g${flipAttr(seg.flip)}>${altFrames(pre, POSE_FRAMES[seg.pose], POSE_PERIOD[seg.pose])}${fx}</g>${zs}`;
          poseBody.set(key, seg.pose === 'play' ? `<g class="bob">${inner}</g>` : inner);
        }
      } else {
        const plan = plans[seg.i] as (typeof plans)[number];
        const beats = plan.beats.map((b: Beat, k) => {
          const bc = `g${idx}s${t0.toFixed(0)}b${k}`;
          const b0 = t0 + b.from * seg.sec;
          const b1 = t0 + b.to * seg.sec;
          css.push(`.${bc}{opacity:0;animation:${bc}k ${r3(loop)}s linear infinite}`);
          if (b.move) {
            // 움직이는 장면: 구간 안에서만 보이면서 위치가 변한다(트랙 위에 얹힌 상대 이동)
            const f = (tt: number): number => r3((tt / loop) * 100);
            const dx = (v: number): number => r3(v * seg.dir);
            css.push(
              `@keyframes ${bc}k{0%{opacity:0}${pct(Math.max(0, f(b0) - EPS))}{opacity:0}${pct(f(b0))}{opacity:1;transform:translate(${dx(b.move.dx0)}px,${b.move.dy0}px)}${pct(f(b1))}{opacity:1;transform:translate(${dx(b.move.dx1)}px,${b.move.dy1}px)}${pct(f(b1) + EPS)}{opacity:0}100%{opacity:0}}`,
            );
          } else css.push(visibleIntervals(`${bc}k`, [[b0, b1]], loop));
          const flipped = (seg.dir === -1) !== !!b.flip;
          let inner = `<g${flipAttr(flipped)}>${altFrames(pre, b.frames, 0.8)}${b.fx ? fxArt(b.fx) : ''}</g>`;
          if (b.bob) inner = `<g class="bob">${inner}</g>`;
          if (b.shake) inner = `<g class="shk">${inner}</g>`;
          return `<g class="${bc}">${inner}</g>`;
        });
        sigGroups.push(beats.join(''));
      }
    }
    const poseSvg = [...poseBody].map(([key, svg]) => {
      const cls = `q${idx}${key}`;
      css.push(`.${cls}{opacity:0;animation:${cls}k ${r3(loop)}s linear infinite}`, visibleIntervals(`${cls}k`, ivs.get(key) as [number, number][], loop));
      return `<g class="${cls}">${svg}</g>`;
    });
    const shadow = swims ? '' : `<ellipse cx="${r3(PET / 2)}" cy="${r3(PET * (31 / 32) + 0.5)}" rx="${r3(PET * 0.3)}" ry="1.6" fill="#000" fill-opacity=".25"/>`;
    // 앞뒤 겹침: 하루 동안 발 높이의 평균이 낮은(안쪽) 펫을 먼저 그린다
    const meanY = keys.reduce((sum, k) => sum + k.p[1], 0) / keys.length;
    body.push({
      y: meanY,
      svg: `<g class="t${idx}"><g transform="translate(${r3(-PET / 2)},${r3(-PET * (31 / 32))})">${shadow}<g transform="scale(${ps})">${poseSvg.join('')}${sigGroups.join('')}</g>${swims ? waterFront(PET, bg) : ''}</g></g>`,
    });
    const f0 = day.start;
    const tagLabel = p.name?.trim() || getSpecies(p.pet.speciesId as SpeciesId).name;
    const tag = nameTag(levelOf(p.pet.xp), tagLabel, `n${idx}`, 0);
    // 이름표는 다른 펫에 가리지 않게 맨 위 층에 따로 두고, 같은 트랙을 따라 움직이게 한다
    tags.push(`<g class="u${idx}">${tag}</g>`);
    stills.push(
      `<g class="still" opacity="0"><g transform="translate(${f0[0]},${f0[1]}) scale(${r3(depth(f0[1]))}) translate(${r3(-PET / 2)},${r3(-PET * (31 / 32))})"><g transform="scale(${ps})"><use href="#${useFrame(pre, 'idleA')}"/></g></g><g transform="translate(${f0[0]},${r3(f0[1] - PET * (31 / 32) * depth(f0[1]))}) scale(${r3(tagDepth(f0[1]))})">${nameTag(levelOf(p.pet.xp), tagLabel, `n${idx}s`, 0, false)}</g></g>`,
    );
  });

  // 뒤(위쪽)에 있는 펫부터 그려서 앞(아래쪽) 펫이 위로 오게 한다
  body.sort((a, b) => a.y - b.y);
  const stats = partyStats(list);
  const label = `${stats.count} pets playing together, top level ${stats.topLevel}`;
  const chips: [string, string][] = [['PETS', `${stats.count}/${PARTY_MAX}`]];
  const chipsSvg = chips
    .map(([k, v], i) => {
      const x = PARTY_W - 14 - (chips.length - i) * 78 + 6;
      return (
        rect(x, ARENA_H + 8, 72, 32, COLORS.chip) +
        `<text x="${x + 36}" y="${ARENA_H + 20}" text-anchor="middle" font-size="8" fill="${COLORS.mute}">${k}</text><text x="${x + 36}" y="${ARENA_H + 34}" text-anchor="middle" font-size="13" font-weight="700" fill="${COLORS.white}">${esc(v)}</text>`
      );
    })
    .join('');

  // 배경 그림의 CSS 도 <style> 에 들어가야 하므로 그림을 먼저 만든다
  const arena = arenaArt(bg, css);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PARTY_W}" height="${PARTY_H}" viewBox="0 0 ${PARTY_W} ${PARTY_H}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}" font-family="'Courier New', Consolas, 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', monospace">`,
    `<title>${esc(label)}</title>`,
    `<style>${css.join('')}</style>`,
    `<defs>${defs.join('')}</defs>`,
    rect(0, 0, PARTY_W, PARTY_H, SKY[bg]),
    arena,
    body.map((b) => b.svg).join(''),
    tags.join(''),
    stills.join(''),
    rect(0, ARENA_H, PARTY_W, 2, COLORS.line),
    rect(0, ARENA_H + 2, PARTY_W, PARTY_H - ARENA_H - 2, '#232640'),
    rect(14, ARENA_H + 16, 8, 8, COLORS.accent),
    `<text x="28" y="${ARENA_H + 25}" font-size="14" font-weight="700" fill="${COLORS.accent}">MY PET PARTY</text>`,
    chipsSvg,
    `<rect x="2" y="2" width="${PARTY_W - 4}" height="${PARTY_H - 4}" fill="none" stroke="${COLORS.line}" stroke-width="4"/>`,
    `</svg>`,
  ].join('\n');
}
