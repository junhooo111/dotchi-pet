/**
 * 파티 카드의 배경 그림: 프로필에 오래 걸어 두는 얼굴이라 장면마다 겹겹의 풍경(하늘·먼 산·마을/숲·땅)과 작은 움직임(별·눈·반딧불·구름·나비)을 넣는다.
 * 모두 SVG 도형이고 자바스크립트 없이 CSS 애니메이션만 쓴다(<img> 로 걸어도 재생된다). 무작위처럼 보이는 배치는 시드 고정이라 같은 카드는 늘 같은 그림이다.
 * 좌표: 가로 600 × 세로 250(아래 정보줄 위). 땅은 y=100 부터이고 펫은 그 위를 걷는다.
 */
import type { CardBackground } from './card-scenes.js';
import { broadleaf, conifer, xmasTree, type LeafPalette } from './card-party-trees.js';

export const ART_W = 600;
export const ART_H = 250;
export const HORIZON = 100;

/** 시드로 같은 수열을 되풀이하는 난수(mulberry32) */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Art {
  svg: string;
  css: string;
}

export const n1 = (v: number): number => Math.round(v * 10) / 10;
export const rc = (x: number, y: number, w: number, h: number, fill: string, extra = ''): string => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}"${extra}/>`;
export const ci = (x: number, y: number, r: number, fill: string, extra = ''): string => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${extra}/>`;
export const poly = (pts: readonly (readonly [number, number])[], fill: string, extra = ''): string => `<polygon points="${pts.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ')}" fill="${fill}"${extra}/>`;
export const lin = (id: string, stops: readonly [number, string][], x2 = 0, y2 = 1): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const rad = (id: string, color: string, a0: number): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${a0}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

/** 가로로 이어지는 능선(산·언덕): 사인파 몇 개를 겹쳐 부드럽게 오르내린다 */
export function ridge(r: () => number, base: number, amp: number, fill: string, bottom = HORIZON + 2, step = 12): string {
  const f1 = 0.008 + r() * 0.01;
  const f2 = 0.02 + r() * 0.02;
  const p1 = r() * 6;
  const p2 = r() * 6;
  const pts: [number, number][] = [];
  for (let x = 0; x <= ART_W + step; x += step) pts.push([x, base - amp * (0.6 * Math.sin(x * f1 + p1) + 0.4 * Math.sin(x * f2 + p2) + 0.5)]);
  return poly([...pts, [ART_W + step, bottom], [0, bottom]], fill);
}

/** 땅 질감: 가로 줄무늬(원근) */
function groundRows(fill: string, opacity: number): string {
  let s = '';
  for (let y = HORIZON + 8, i = 0; y < ART_H; i++) {
    const h = 3 + i * 1.3;
    if (i % 2 === 0) s += rc(0, y, ART_W, h, fill, ` fill-opacity="${opacity}"`);
    y += h + 2 + i * 0.6;
  }
  return s;
}

export const star = (x: number, y: number, big: boolean, c: string, cls: string): string =>
  big ? `<g${cls ? ` class="${cls}"` : ''}>${rc(x, y - 1.5, 1, 4, c)}${rc(x - 1.5, y, 4, 1, c)}</g>` : rc(x, y, 1.2, 1.2, c, cls ? ` class="${cls}"` : '');

// ---------------------------------------------------------------------------------------------------------------------
// 밤 마을
// ---------------------------------------------------------------------------------------------------------------------
function nightArt(): Art {
  const r = rng(11);
  let s = `<defs>${lin('nsky', [
    [0, '#0d1030'],
    [0.55, '#25296a'],
    [1, '#5b4a90'],
  ])}${lin('ngr', [
    [0, '#34447f'],
    [1, '#1b2656'],
  ])}${rad('nmoon', '#fff1c0', 0.5)}${rad('nlamp', '#ffd98a', 0.65)}</defs>`;
  s += rc(0, 0, ART_W, HORIZON + 4, 'url(#nsky)');
  // 별
  for (let i = 0; i < 70; i++) {
    const big = i % 9 === 0;
    s += star(r() * ART_W, r() * 66, big, i % 4 === 0 ? '#ffe9a8' : i % 3 === 0 ? '#bcb0ff' : '#ffffff', i % 5 === 0 ? 'tw1' : i % 7 === 0 ? 'tw2' : '');
  }
  // 달: 번짐 + 본체 + 분화구
  s += ci(498, 34, 46, 'url(#nmoon)') + ci(498, 34, 14, '#fff1c0') + ci(493, 30, 3.2, '#e6d49c') + ci(503, 39, 2.4, '#e6d49c') + ci(502, 28, 1.8, '#e6d49c');
  // 먼 산과 낮은 언덕
  s += ridge(r, 82, 34, '#1a1f52') + ridge(r, 90, 22, '#222a62');
  // 마을 집들(실루엣 + 따뜻한 창문)
  const houses: [number, number, number][] = [
    [24, 38, 26],
    [78, 30, 20],
    [150, 42, 28],
    [236, 32, 22],
    [330, 40, 26],
    [402, 30, 20],
    [440, 36, 24],
    [528, 34, 22],
  ];
  houses.forEach(([x, w, h], i) => {
    const y = HORIZON - h + 2;
    s +=
      rc(x, y, w, h, '#2a2c62') +
      poly(
        [
          [x - 4, y],
          [x + w / 2, y - 13],
          [x + w + 4, y],
        ],
        '#3a3070',
      );
    if (i % 3 === 0) s += rc(x + w - 9, y - 16, 5, 11, '#2a2c62');
    const cols = Math.max(1, Math.floor(w / 13));
    for (let c = 0; c < cols; c++) s += rc(x + 5 + c * 12, y + 6, 5, 6, '#ffd166', i % 2 === c % 2 ? ' class="tw1"' : '') + rc(x + 5 + c * 12, y + 6, 5, 1, '#fff2b0');
    s += rc(x + w / 2 - 3, y + h - 8, 6, 8, '#1b1a40');
  });
  // 소나무
  [12, 62, 196, 296, 372, 478, 568].forEach((x, i) => {
    s += conifer(x, HORIZON + 2, i % 2 ? 0.75 : 0.95, { dark: '#10303a', mid: '#18424f', light: '#2a6270', trunk: '#2a2230' });
  });
  // 땅과 결, 풀과 꽃
  s += rc(0, HORIZON, ART_W, ART_H - HORIZON, 'url(#ngr)') + rc(0, HORIZON, ART_W, 2, '#5a74b8') + groundRows('#6a82c8', 0.07);
  for (let i = 0; i < 110; i++) {
    const y = HORIZON + 8 + r() * (ART_H - HORIZON - 12);
    const k = 0.7 + ((y - HORIZON) / (ART_H - HORIZON)) * 0.9;
    const x = r() * ART_W;
    s += rc(x, y - 3 * k, 1, 3 * k, '#5b7bc0') + rc(x + 2 * k, y - 4 * k, 1, 4 * k, '#6f8fd4') + rc(x - 2 * k, y - 2 * k, 1, 2 * k, '#4c6aae');
  }
  const flowerColors = ['#ff9fd0', '#ffe27a', '#e8eaff', '#b69cff'];
  for (let i = 0; i < 30; i++) {
    const y = HORIZON + 10 + r() * (ART_H - HORIZON - 18);
    const x = r() * ART_W;
    const c = flowerColors[i % 4] as string;
    s += rc(x, y, 2, 2, c) + rc(x + 0.5, y + 2, 1, 2, '#3f5f9a');
  }
  // 울타리(뒤쪽)
  for (let x = 6; x < ART_W; x += 15)
    s +=
      rc(x, HORIZON + 4, 2.4, 10, '#4b4f96') +
      poly(
        [
          [x, HORIZON + 4],
          [x + 1.2, HORIZON + 1.5],
          [x + 2.4, HORIZON + 4],
        ],
        '#5b60aa',
      );
  s += rc(0, HORIZON + 6, ART_W, 1.6, '#4b4f96') + rc(0, HORIZON + 10, ART_W, 1.6, '#4b4f96');
  // 가로등
  s += rc(570, HORIZON - 10, 3, 48, '#3a3f6e') + rc(566, HORIZON - 12, 11, 5, '#3a3f6e') + ci(571.5, HORIZON - 8, 28, 'url(#nlamp)', ' class="tw2"') + rc(568, HORIZON - 9, 7, 5, '#ffe9a0');
  // 반딧불
  for (let i = 0; i < 14; i++) s += `<circle class="ff ff${i % 3}" cx="${n1(r() * ART_W)}" cy="${n1(HORIZON + 10 + r() * 110)}" r="1.4" fill="#fff6a0" style="animation-delay:${n1(r() * 4)}s"/>`;
  s += rc(0, ART_H - 5, ART_W, 5, '#141a40', ' fill-opacity=".5"');
  const css =
    '.ff{animation:ffl 4s ease-in-out infinite}.ff1{animation-duration:5.2s}.ff2{animation-duration:3.4s}@keyframes ffl{0%{opacity:0;transform:translate(0,0)}35%{opacity:1}70%{opacity:.8;transform:translate(8px,-6px)}100%{opacity:0;transform:translate(14px,-2px)}}';
  return { svg: s, css };
}

// ---------------------------------------------------------------------------------------------------------------------
// 도시(해질녘)
// ---------------------------------------------------------------------------------------------------------------------
function cityArt(): Art {
  const r = rng(23);
  let s = `<defs>${lin('csky', [
    [0, '#1c2250'],
    [0.45, '#6b4f93'],
    [0.8, '#e0856e'],
    [1, '#ffc58a'],
  ])}${lin('cgr', [
    [0, '#575c7a'],
    [1, '#383c58'],
  ])}${rad('csun', '#ffd9a0', 0.7)}${rad('clamp', '#ffe3a0', 0.6)}</defs>`;
  s += rc(0, 0, ART_W, HORIZON + 4, 'url(#csky)');
  for (let i = 0; i < 22; i++) s += star(r() * ART_W, r() * 40, false, '#ffffff', i % 4 === 0 ? 'tw1' : '');
  // 지는 해와 구름
  s += ci(430, 94, 62, 'url(#csun)') + ci(430, 96, 18, '#ffe2b0');
  const cloud = (x: number, y: number, w: number, c: string, cls: string): string => `<g class="${cls}">${rc(x, y, w, 4, c)}${rc(x + 8, y - 3, w * 0.6, 3, c)}${rc(x + w * 0.3, y + 4, w * 0.5, 2, c)}</g>`;
  s += cloud(40, 34, 70, '#f2a9a0', 'cl1') + cloud(250, 52, 90, '#e8929a', 'cl2') + cloud(470, 28, 60, '#f6b8a0', 'cl1');
  // 먼 스카이라인(밝은 색), 가까운 스카이라인(어두운 색 + 켜진 창)
  const skyline = (seed: number, base: number, wMin: number, wMax: number, hMin: number, hMax: number, body: string, win: string, density: number, lit: boolean): string => {
    const q = rng(seed);
    let out = '';
    for (let x = -6; x < ART_W;) {
      const w = wMin + q() * (wMax - wMin);
      const h = hMin + q() * (hMax - hMin);
      const y = base - h;
      out += rc(x, y, w, h + 2, body);
      if (q() < 0.3) out += rc(x + w / 2 - 0.8, y - 10, 1.6, 10, body) + (lit ? ci(x + w / 2, y - 10, 1.6, '#ff5050', ' class="tw1"') : '');
      if (q() < 0.25) out += rc(x + 3, y - 4, w - 6, 4, body);
      for (let wy = y + 5; wy < base - 4; wy += 7) for (let wx = x + 3.5; wx < x + w - 4; wx += 6) if (q() < density) out += rc(wx, wy, 3, 3.5, win, lit && q() < 0.12 ? ' class="tw2"' : '');
      x += w + 1 + q() * 2;
    }
    return out;
  };
  s += skyline(5, HORIZON + 1, 18, 32, 28, 64, '#4a4778', '#8a82b8', 0.25, false);
  s += skyline(9, HORIZON + 2, 22, 40, 18, 46, '#2c2d57', '#ffd166', 0.5, true);
  // 보도(바닥): 연석, 타일 이음매, 맨홀, 가로수 화분
  s += rc(0, HORIZON, ART_W, ART_H - HORIZON, 'url(#cgr)') + rc(0, HORIZON, ART_W, 5, '#7b7fa0') + rc(0, HORIZON + 5, ART_W, 1.5, '#2a2c48') + groundRows('#8a8fb0', 0.06);
  for (let x = 0; x <= ART_W; x += 40) s += rc(x, HORIZON + 7, 1, ART_H - HORIZON, '#2a2c48', ' fill-opacity=".35"');
  s += `<ellipse cx="330" cy="228" rx="16" ry="4.5" fill="#2a2c48"/><ellipse cx="330" cy="227" rx="12" ry="3" fill="#4a4e6e"/>`;
  // 가로수 화분
  const planter = (x: number): string =>
    rc(x - 11, HORIZON + 8, 22, 10, '#6a4a3a') +
    rc(x - 13, HORIZON + 6, 26, 4, '#8a6a52') +
    rc(x - 1.5, HORIZON - 22, 3, 28, '#5a3f2e') +
    [
      [-9, -22, 9],
      [8, -24, 10],
      [0, -34, 11],
      [-5, -14, 8],
      [7, -12, 8],
    ]
      .map(([dx, dy, rr], i) => ci(x + (dx as number), HORIZON + (dy as number), rr as number, i % 2 ? '#3f8a52' : '#4fa060'))
      .join('');
  s += planter(160) + planter(470);
  // 가로등(긴 팔 + 따뜻한 빛)
  [70, 300, 545].forEach((x, i) => {
    s +=
      rc(x - 1.5, HORIZON - 26, 3, 52, '#2a2c48') +
      rc(x - 1.5, HORIZON - 28, 14, 3, '#2a2c48') +
      ci(x + 11, HORIZON - 22, 26, 'url(#clamp)', i % 2 ? ' class="tw2"' : ' class="tw1"') +
      rc(x + 8, HORIZON - 26, 7, 4, '#ffe9a0');
  });
  // 벤치
  s += rc(366, HORIZON + 16, 34, 3, '#7a5a3e') + rc(366, HORIZON + 10, 34, 3, '#8a6a4a') + rc(368, HORIZON + 19, 3, 6, '#3a3e58') + rc(395, HORIZON + 19, 3, 6, '#3a3e58');
  s += rc(0, ART_H - 5, ART_W, 5, '#23253f', ' fill-opacity=".5"');
  const css = '.cl1{animation:cld 40s linear infinite}.cl2{animation:cld 60s linear infinite}@keyframes cld{0%{transform:translate(-60px,0)}100%{transform:translate(120px,0)}}';
  return { svg: s, css };
}

/** 썰매 그림에 쓰는 그라데이션(한 번만 정의) */
const SLEIGH_DEFS =
  '<defs><radialGradient id="slglow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><radialGradient id="slnose"><stop offset="0" stop-color="#ff5a5a" stop-opacity=".95"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></radialGradient><linearGradient id="slbody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8505a"/><stop offset="1" stop-color="#a82a36"/></linearGradient><linearGradient id="sltrail" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff3b0" stop-opacity=".8"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient></defs>';

/** 루돌프 한 마리(오른쪽을 본다). 몸통·가슴 털·머리·갈래 뿔·고삐 방울·달리는 다리 두 동작. lead 면 코가 빨갛게 빛난다. */
function reindeerArt(x: number, y: number, lead: boolean, phase: number): string {
  const fur = '#946038';
  const furDark = '#6f4526';
  const furLight = '#b98456';
  const horn = '#e9dcb8';
  const hornDark = '#bfae84';
  const legA = `<path d="M7 14 L3 25 L6 26 L11 15 Z M21 14 L27 23 L30 22 L25 12 Z" fill="${furDark}"/><path d="M12 14 L16 24 L19 23 L17 13 Z M17 14 L22 22 L24 20 L21 12 Z" fill="${fur}"/><rect x="2.4" y="24.6" width="4.4" height="2.2" fill="#2a1a10"/><rect x="28" y="21.8" width="3.6" height="2.2" fill="#2a1a10"/>`;
  const legB = `<path d="M8 14 L8 23 L11 23 L12 14 Z M18 14 L18 23 L21 23 L22 14 Z" fill="${furDark}"/><path d="M13 14 L13 22 L16 22 L16 14 Z M22 13 L23 21 L26 21 L25 12 Z" fill="${fur}"/><rect x="7" y="22.6" width="4.6" height="2.2" fill="#2a1a10"/><rect x="17.4" y="22.6" width="4.6" height="2.2" fill="#2a1a10"/>`;
  return (
    `<g transform="translate(${x},${y})"><g class="slbob" style="animation-delay:-${(phase * 0.45).toFixed(2)}s">` +
    // 다리(두 동작을 번갈아)
    `<g class="gl0">${legA}</g><g class="gl1">${legB}</g>` +
    // 꼬리·몸통·배·가슴 털
    `<path d="M1 7 C-3 5 -3 11 1 11 Z" fill="#ffffff"/>` +
    `<path d="M1 8 C1 1 12 -1 21 1 C27 2 29 7 26 12 C21 16 6 16 2 12 Z" fill="${fur}"/>` +
    `<path d="M3 11 C8 15 20 15 25 11 C22 16 6 16 3 11 Z" fill="${furLight}"/>` +
    `<path d="M22 3 C27 4 30 8 27 13 C25 10 23 8 21 7 Z" fill="#f3e6d0"/>` +
    // 고삐 띠와 방울
    `<path d="M10 1 C11 6 11 11 9 15" stroke="#d9433f" stroke-width="2" fill="none"/><circle cx="10.4" cy="9" r="1.6" fill="#ffd166"/><circle cx="10.4" cy="9" r=".6" fill="#b8860b"/>` +
    // 목과 머리
    `<path d="M20 2 C23 -3 27 -8 31 -9 L33 -4 C30 -2 28 2 26 6 Z" fill="${fur}"/>` +
    `<path d="M29 -11 C34 -13 39 -10 40 -6 C40 -3 36 -2 33 -3 C30 -3 28 -7 29 -11 Z" fill="${fur}"/>` +
    `<path d="M33 -5 C36 -4 40 -4 40 -6 C40 -3 36 -1 33 -2 Z" fill="${furLight}"/>` +
    `<path d="M29 -11 L27 -16 L32 -13 Z" fill="${furDark}"/>` +
    `<circle cx="34" cy="-9" r="1" fill="#1a0f08"/><circle cx="34.3" cy="-9.3" r=".3" fill="#fff"/>` +
    // 뿔: 줄기에서 두세 갈래
    `<path d="M31 -12 C30 -18 31 -23 34 -27 M31 -17 C34 -18 37 -20 38 -24 M32 -21 C29 -22 27 -24 27 -27" stroke="${horn}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
    `<path d="M34 -12 C35 -17 38 -21 41 -23 M36 -17 C38 -17 40 -18 41 -20" stroke="${hornDark}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
    // 코(맨 앞은 빨간 코가 빛난다)
    (lead
      ? `<circle cx="40.2" cy="-5.6" r="6" fill="url(#slnose)" class="tw1"/><circle cx="40.2" cy="-5.6" r="2" fill="#ff3b3b"/><circle cx="39.6" cy="-6.2" r=".6" fill="#ffd0d0"/>`
      : `<circle cx="40" cy="-5.6" r="1.6" fill="#2a1a10"/>`) +
    `</g></g>`
  );
}

/** 하늘을 나는 산타 썰매(오른쪽을 보고 왼쪽 위가 원점, 폭 약 230): 뒤에 썰매와 산타, 앞에 루돌프 셋. 빛 번짐과 꼬리별이 따라온다. */
function sleighArt(withDefs: boolean): string {
  const trail =
    `<rect x="-60" y="14" width="64" height="5" fill="url(#sltrail)"/>` +
    [-8, -22, -38, -52, -14, -30].map((dx, i) => `<path d="M${dx} ${12 + (i % 3) * 7} l1.2 -3 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 Z" fill="#fff6c0" class="${i % 2 ? 'tw1' : 'tw2'}"/>`).join('');
  const sleigh =
    // 빛 번짐
    `<ellipse cx="98" cy="10" rx="120" ry="34" fill="url(#slglow)"/>` +
    // 날(말린 금색 레일)
    `<path d="M12 44 C4 44 0 38 4 33 C7 30 11 32 9 35" stroke="#ffd166" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M12 44 L102 44 C108 44 110 40 108 38" stroke="#ffd166" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M24 43 L24 36 M58 43 L58 36 M90 43 L90 36" stroke="#d9a63a" stroke-width="2"/>` +
    // 몸통: 앞이 말려 올라간 붉은 썰매
    `<path d="M10 16 C8 26 12 38 28 38 L100 38 C110 38 114 28 116 14 L106 18 L100 28 L32 28 L22 20 Z" fill="url(#slbody)"/>` +
    `<path d="M10 16 L22 20 L32 28 L100 28 L106 18 L116 14" stroke="#ffd166" stroke-width="2" fill="none" stroke-linejoin="round"/>` +
    `<path d="M28 38 L100 38" stroke="#7a1f2a" stroke-width="2"/><circle cx="38" cy="33" r="1.6" fill="#ffd166"/><circle cx="52" cy="33" r="1.6" fill="#ffd166"/><circle cx="66" cy="33" r="1.6" fill="#ffd166"/><circle cx="80" cy="33" r="1.6" fill="#ffd166"/><circle cx="94" cy="33" r="1.6" fill="#ffd166"/>` +
    // 선물 자루(뒤)
    `<path d="M76 22 C70 6 84 -4 98 2 C110 6 112 18 108 24 Z" fill="#8a5a2b"/><path d="M80 12 C86 6 98 6 104 12" stroke="#6b4226" stroke-width="1.4" fill="none"/><path d="M92 2 C94 -2 98 -2 100 2" stroke="#ffd34a" stroke-width="2.4" fill="none"/>` +
    `<rect x="86" y="-9" width="9" height="9" fill="#4fc3f7"/><rect x="89.6" y="-9" width="2" height="9" fill="#fff"/><rect x="86" y="-5.6" width="9" height="2" fill="#fff"/>` +
    `<rect x="97" y="-6" width="8" height="8" fill="#a56cf5"/><rect x="100.4" y="-6" width="1.8" height="8" fill="#ffe066"/>` +
    // 산타: 몸·털 띠·벨트·머리·수염·모자·흔드는 팔
    `<path d="M46 26 C44 14 52 8 60 8 C68 8 74 14 72 26 Z" fill="#e5484d"/><rect x="45" y="22" width="28" height="3.6" fill="#2a1a10"/><rect x="55" y="21.6" width="8" height="4.6" fill="#ffd166"/><rect x="57" y="23" width="4" height="1.8" fill="#2a1a10"/>` +
    `<path d="M47 26 C48 22 70 22 71 26 Z" fill="#ffffff"/>` +
    `<circle cx="62" cy="1" r="7.4" fill="#ffd2a8"/><circle cx="64" cy="0" r="0.9" fill="#2a1a10"/><circle cx="59" cy="0" r="0.9" fill="#2a1a10"/><circle cx="61.4" cy="3" r="1.6" fill="#f0a890"/>` +
    `<path d="M55 3 C55 12 59 14 62 14 C65 14 69 12 69 3 C66 6 58 6 55 3 Z" fill="#ffffff"/><circle cx="56" cy="5" r="2.4" fill="#fff"/><circle cx="68" cy="5" r="2.4" fill="#fff"/>` +
    `<path d="M54 -3 C54 -12 62 -16 72 -10 C77 -7 80 -2 81 2 C77 -3 72 -4 66 -3 Z" fill="#e5484d"/><path d="M54 -3 C60 -6 70 -6 78 -1 L77 2 C70 -2 61 -2 54 0 Z" fill="#ffffff"/><circle cx="81" cy="3" r="3" fill="#ffffff"/>` +
    `<g class="slwave"><path d="M70 14 C76 12 80 8 83 3" stroke="#e5484d" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="84" cy="1.4" r="3" fill="#fff"/></g>`;
  const deer = reindeerArt(122, 14, false, 2) + reindeerArt(158, 12, false, 1) + reindeerArt(194, 10, true, 0);
  // 고삐: 썰매 앞에서 세 마리 코앞까지 이어지는 금빛 줄
  const reins = `<path d="M116 16 C140 22 160 10 182 18 C196 20 210 14 224 8" stroke="#ffd166" stroke-width="1.2" fill="none" opacity=".85"/>`;
  return `${withDefs ? SLEIGH_DEFS : ''}<g transform="scale(.8)">${trail}${sleigh}${reins}${deer}</g>`;
}

// ---------------------------------------------------------------------------------------------------------------------
// 크리스마스(눈 오는 밤)
// ---------------------------------------------------------------------------------------------------------------------
function christmasArt(): Art {
  const r = rng(37);
  let s = `<defs>${lin('xsky', [
    [0, '#0a1230'],
    [0.5, '#1b3a72'],
    [1, '#4a76ae'],
  ])}${lin('xgr', [
    [0, '#f4f8ff'],
    [0.6, '#d6e3f4'],
    [1, '#b9cbe6'],
  ])}${rad('xmoon', '#e6f2ff', 0.5)}${rad('xwin', '#ffd98a', 0.6)}</defs>`;
  s += rc(0, 0, ART_W, HORIZON + 4, 'url(#xsky)');
  for (let i = 0; i < 60; i++) s += star(r() * ART_W, r() * 62, i % 10 === 0, i % 4 === 0 ? '#ffe9a8' : '#ffffff', i % 5 === 0 ? 'tw1' : i % 7 === 0 ? 'tw2' : '');
  // 오로라(옅게 일렁임)
  s += `<g class="tw2"><polygon points="0,50 90,30 220,44 330,24 460,40 600,20 600,46 460,58 330,42 220,62 90,50 0,68" fill="#5cf0b0" fill-opacity=".1"/></g>`;
  s += ci(88, 32, 40, 'url(#xmoon)') + ci(88, 32, 12, '#eef6ff') + ci(84, 29, 2.6, '#cfe0f2') + ci(92, 36, 2, '#cfe0f2');
  // 눈 덮인 먼 산(흰 봉우리)과 가까운 언덕
  const peaks: [number, number][] = [
    [-10, 90],
    [60, 50],
    [130, 84],
    [210, 44],
    [300, 86],
    [390, 54],
    [470, 88],
    [560, 48],
    [620, 90],
  ];
  s += poly([...peaks.map(([x, y]) => [x, y] as [number, number]), [620, HORIZON + 2], [-10, HORIZON + 2]], '#3b5c92');
  peaks.forEach(([x, y], i) => {
    if (i % 2 === 1)
      s += poly(
        [
          [x - 14, y + 14],
          [x, y],
          [x + 14, y + 14],
          [x + 6, y + 11],
          [x, y + 16],
          [x - 7, y + 11],
        ],
        '#f2f7ff',
      );
  });
  s += ridge(r, 90, 18, '#cfdcf0') + ridge(r, 96, 10, '#e4edf8');
  // 언덕 위 오두막: 굴뚝 연기, 눈 지붕, 따뜻한 창, 지붕 전구
  const hx = 478;
  s +=
    rc(hx, HORIZON - 26, 52, 28, '#6a3a3a') +
    poly(
      [
        [hx - 6, HORIZON - 26],
        [hx + 26, HORIZON - 46],
        [hx + 58, HORIZON - 26],
      ],
      '#f2f7ff',
    ) +
    poly(
      [
        [hx - 6, HORIZON - 26],
        [hx + 26, HORIZON - 46],
        [hx + 58, HORIZON - 26],
        [hx + 50, HORIZON - 24],
        [hx + 26, HORIZON - 40],
        [hx + 2, HORIZON - 24],
      ],
      '#c8d6ea',
    ) +
    rc(hx + 38, HORIZON - 50, 8, 14, '#7a4a4a') +
    rc(hx + 37, HORIZON - 52, 10, 3, '#f2f7ff');
  s +=
    rc(hx + 8, HORIZON - 18, 12, 10, '#ffd166', ' class="tw1"') +
    rc(hx + 8, HORIZON - 18, 12, 1, '#fff2b0') +
    rc(hx + 32, HORIZON - 18, 12, 10, '#ffd166') +
    ci(hx + 14, HORIZON - 12, 20, 'url(#xwin)') +
    rc(hx + 23, HORIZON - 14, 6, 14, '#4a2a2a');
  s += `<g class="fxup2"><circle cx="${hx + 42}" cy="${HORIZON - 56}" r="4" fill="#ffffff" fill-opacity=".6"/><circle cx="${hx + 46}" cy="${HORIZON - 64}" r="5" fill="#ffffff" fill-opacity=".4"/></g>`;
  for (let i = 0; i < 9; i++) s += ci(hx - 3 + i * 7.2, HORIZON - 26 + (i % 2) * 1.5, 1.6, ['#ff5d6c', '#ffe066', '#6bd36b', '#4fc3f7'][i % 4] as string, i % 2 ? ' class="tw1"' : ' class="tw2"');
  // 눈 쌓인 전나무 숲
  [20, 52, 150, 246, 340, 420, 590].forEach((x, i) => {
    s += conifer(x, HORIZON + 3, 0.7 + (i % 3) * 0.15, { dark: '#123f33', mid: '#1c5a46', light: '#2f8062', trunk: '#4a3030', snow: '#eef5ff' }, 4);
  });
  // 눈밭: 푸른 그림자 둔덕과 반짝임
  s += rc(0, HORIZON, ART_W, ART_H - HORIZON, 'url(#xgr)') + rc(0, HORIZON, ART_W, 2, '#ffffff');
  for (let i = 0; i < 26; i++) {
    const y = HORIZON + 10 + r() * (ART_H - HORIZON - 18);
    s += `<ellipse cx="${n1(r() * ART_W)}" cy="${n1(y)}" rx="${n1(14 + r() * 24)}" ry="${n1(2 + r() * 3)}" fill="#9db6d8" fill-opacity=".28"/>`;
  }
  for (let i = 0; i < 40; i++) s += rc(r() * ART_W, HORIZON + 6 + r() * (ART_H - HORIZON - 10), 1.4, 1.4, '#ffffff', i % 3 === 0 ? ' class="tw1"' : i % 3 === 1 ? ' class="tw2"' : '');
  // 장식 트리(왼쪽 뒤): 별·구슬·전구와 선물
  const tx = 40;
  const tb = HORIZON + 26;
  s += xmasTree(tx, tb, 1.35);
  s +=
    rc(tx + 16, tb, 14, 11, '#d9433f') +
    rc(tx + 22, tb, 2.4, 11, '#ffe066') +
    rc(tx + 16, tb + 4, 14, 2.4, '#ffe066') +
    rc(tx - 36, tb + 2, 12, 9, '#3f7ad9') +
    rc(tx - 31, tb + 2, 2.4, 9, '#ffffff') +
    rc(tx - 36, tb + 5, 12, 2.4, '#ffffff');
  // 눈사람(오른쪽 앞)
  const sx = 560;
  const sb = 214;
  s +=
    ci(sx, sb, 11, '#f4f8ff') +
    ci(sx, sb - 16, 8, '#f4f8ff') +
    ci(sx, sb - 28, 6, '#f4f8ff') +
    rc(sx - 4, sb - 30, 1.6, 1.6, '#222') +
    rc(sx + 2.4, sb - 30, 1.6, 1.6, '#222') +
    poly(
      [
        [sx, sb - 28],
        [sx + 7, sb - 27],
        [sx, sb - 26],
      ],
      '#ff8a3a',
    ) +
    rc(sx - 7, sb - 35, 14, 2.6, '#222') +
    rc(sx - 4.5, sb - 43, 9, 9, '#222') +
    rc(sx - 7, sb - 24, 14, 2.6, '#d9433f');
  // 하늘을 오가는 산타 썰매: 갈 때는 위쪽 하늘, 돌아올 때는 조금 낮은 하늘로 지나간다
  s += `<g class="slf"><g class="slbob">${sleighArt(true)}</g></g><g class="slb"><g transform="scale(-1,1)"><g class="slbob slbob2">${sleighArt(false)}</g></g></g>`;
  // 내리는 눈
  for (let i = 0; i < 44; i++)
    s += `<rect class="sn sn${i % 4}" x="${n1(r() * ART_W)}" y="-6" width="${i % 5 === 0 ? 2.4 : 1.6}" height="${i % 5 === 0 ? 2.4 : 1.6}" fill="#ffffff" style="animation-delay:-${n1(r() * 9)}s"/>`;
  s += rc(0, ART_H - 5, ART_W, 5, '#8fa6c8', ' fill-opacity=".45"');
  const css =
    '.slf,.slb{opacity:0}.slf{animation:slf 34s linear infinite}.slb{animation:slb 34s linear infinite}@keyframes slf{0%{opacity:1;transform:translate(-80px,14px) scale(.28)}44%{opacity:1;transform:translate(620px,38px) scale(.6)}44.1%,100%{opacity:0;transform:translate(620px,38px) scale(.6)}}@keyframes slb{0%,50%{opacity:0;transform:translate(730px,40px) scale(.6)}50.1%{opacity:1;transform:translate(730px,40px) scale(.6)}94%{opacity:1;transform:translate(-20px,16px) scale(.28)}94.1%,100%{opacity:0;transform:translate(-20px,16px) scale(.28)}}.gl0{animation:gl .5s step-end infinite}.gl1{animation:gl .5s step-end infinite;animation-delay:-.25s}.slwave{transform-box:fill-box;transform-origin:left bottom;animation:slwave 1s ease-in-out infinite}@keyframes gl{0%{opacity:1}50%{opacity:0}}@keyframes slwave{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(14deg)}}.slbob{animation:slbob 1.8s ease-in-out infinite}.slbob2{animation-delay:-.9s}@keyframes slbob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-4px)}}.sn{animation:snow 7s linear infinite}.sn1{animation-duration:9s}.sn2{animation-duration:6s}.sn3{animation-duration:11s}@keyframes snow{0%{transform:translate(0,0)}50%{transform:translate(-8px,128px)}100%{transform:translate(6px,262px)}}.fxup2{animation:smoke 3s ease-out infinite}@keyframes smoke{0%{opacity:0;transform:translate(0,4px)}30%{opacity:1}100%{opacity:0;transform:translate(6px,-12px)}}';
  return { svg: s, css };
}

// ---------------------------------------------------------------------------------------------------------------------
// 숲(맑은 낮)
// ---------------------------------------------------------------------------------------------------------------------
function forestArt(): Art {
  const r = rng(53);
  let s = `<defs>${lin('fsky', [
    [0, '#6fc0ea'],
    [0.6, '#bfe8f6'],
    [1, '#f5f6d0'],
  ])}${lin('fgr', [
    [0, '#69bd5c'],
    [1, '#3b8546'],
  ])}${rad('fsun', '#fff7c0', 0.75)}</defs>`;
  s += rc(0, 0, ART_W, HORIZON + 4, 'url(#fsky)');
  // 해와 빛줄기
  s += ci(520, 26, 60, 'url(#fsun)') + ci(520, 26, 15, '#fffbd0');
  s += `<g class="tw2">${poly(
    [
      [512, 30],
      [470, HORIZON + 6],
      [520, HORIZON + 6],
    ],
    '#ffffff',
    ' fill-opacity=".09"',
  )}${poly(
    [
      [520, 30],
      [540, HORIZON + 6],
      [590, HORIZON + 6],
    ],
    '#ffffff',
    ' fill-opacity=".08"',
  )}${poly(
    [
      [506, 30],
      [380, HORIZON + 6],
      [430, HORIZON + 6],
    ],
    '#ffffff',
    ' fill-opacity=".06"',
  )}</g>`;
  // 구름
  const cloud = (x: number, y: number, k: number, cls: string): string =>
    `<g class="${cls}">${ci(x, y, 9 * k, '#ffffff')}${ci(x + 12 * k, y - 4 * k, 11 * k, '#ffffff')}${ci(x + 26 * k, y, 9 * k, '#ffffff')}${rc(x - 8 * k, y, 42 * k, 8 * k, '#ffffff')}${rc(x - 8 * k, y + 5 * k, 42 * k, 3 * k, '#dcecf6')}</g>`;
  s += cloud(60, 30, 1, 'cl1') + cloud(230, 52, 0.8, 'cl2') + cloud(360, 24, 0.9, 'cl1');
  // 먼 언덕과 숲 줄기(겹겹이)
  s += ridge(r, 80, 26, '#8cc9a0') + ridge(r, 88, 20, '#6fb48a');
  const far: LeafPalette = { back: '#357a52', mid: '#44966a', front: '#5db07e', hi: '#9fe0b4', trunk: '#4a6a52', trunkDark: '#385440' };
  const near: LeafPalette = { back: '#1f5f3a', mid: '#2c7a48', front: '#46a263', hi: '#b6f0a8', trunk: '#6a4a2e', trunkDark: '#4a3220' };
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 68 + r() * 14;
    s += broadleaf(x, HORIZON - 2, 0.42, far);
  }
  // 앞쪽 큰 나무(뿌리 근처가 펫 뒤로 오게)
  const bigTree = (x: number, k: number): string => broadleaf(x, HORIZON + 14, k, near);
  s += bigTree(38, 0.95) + bigTree(222, 0.8) + bigTree(404, 0.95) + bigTree(578, 0.8);
  // 풀밭: 줄무늬 + 풀·꽃·버섯·돌
  s += rc(0, HORIZON, ART_W, ART_H - HORIZON, 'url(#fgr)') + rc(0, HORIZON, ART_W, 2.5, '#8bd878') + groundRows('#a9e08c', 0.1);
  for (let i = 0; i < 140; i++) {
    const y = HORIZON + 8 + r() * (ART_H - HORIZON - 12);
    const k = 0.7 + ((y - HORIZON) / (ART_H - HORIZON)) * 0.9;
    const x = r() * ART_W;
    s += rc(x, y - 3.4 * k, 1, 3.4 * k, '#8bd878') + rc(x + 2 * k, y - 4.6 * k, 1, 4.6 * k, '#a3e48a') + rc(x - 2 * k, y - 2.4 * k, 1, 2.4 * k, '#5aa853');
  }
  const flowerColors = ['#ffffff', '#ffe066', '#ff9fd0', '#c9a3ff'];
  for (let i = 0; i < 44; i++) {
    const y = HORIZON + 10 + r() * (ART_H - HORIZON - 18);
    const x = r() * ART_W;
    const c = flowerColors[i % 4] as string;
    s += rc(x, y, 1.6, 4, '#3f8a46') + ci(x + 0.8, y - 0.5, 1.9, c) + ci(x + 0.8, y - 0.5, 0.7, '#f2a93a');
  }
  const mush = (x: number, y: number, k: number): string =>
    rc(x - 1.5 * k, y - 4 * k, 3 * k, 5 * k, '#f3ead8') +
    `<ellipse cx="${x}" cy="${n1(y - 5 * k)}" rx="${n1(5 * k)}" ry="${n1(3.4 * k)}" fill="#e0453f"/>` +
    ci(x - 2 * k, y - 6 * k, 0.9 * k, '#fff') +
    ci(x + 2 * k, y - 5 * k, 0.9 * k, '#fff');
  s += mush(150, 232, 1.2) + mush(160, 236, 0.8) + mush(372, 238, 1) + `<ellipse cx="258" cy="${HORIZON + 38}" rx="9" ry="4.5" fill="#9aa3a8"/><ellipse cx="256" cy="${HORIZON + 36}" rx="6" ry="2.6" fill="#b8c0c4"/>`;
  // 흙길 한 갈래
  s += `<ellipse cx="300" cy="238" rx="150" ry="8" fill="#a98458" fill-opacity=".55"/><ellipse cx="300" cy="237" rx="120" ry="5" fill="#c4a070" fill-opacity=".5"/>`;
  // 나비
  const bf = (x: number, y: number, c: string, i: number): string =>
    `<g class="bf bf${i}" style="transform-origin:${x}px ${y}px"><g class="wg">${rc(x - 3, y - 2, 3, 3, c)}${rc(x + 1, y - 2, 3, 3, c)}</g>${rc(x - 0.4, y - 1, 1, 3, '#3a2a2a')}</g>`;
  s += bf(120, 150, '#ff9fd0', 0) + bf(330, 140, '#ffd166', 1) + bf(470, 176, '#9fd0ff', 2);
  s += rc(0, ART_H - 5, ART_W, 5, '#2c6a3a', ' fill-opacity=".45"');
  const css =
    '.cl1{animation:cld 50s linear infinite}.cl2{animation:cld 75s linear infinite}@keyframes cld{0%{transform:translate(-50px,0)}100%{transform:translate(110px,0)}}.bf{animation:bfly 9s ease-in-out infinite}.bf1{animation-duration:12s}.bf2{animation-duration:7s}@keyframes bfly{0%{transform:translate(0,0)}25%{transform:translate(34px,-14px)}50%{transform:translate(70px,6px)}75%{transform:translate(30px,16px)}100%{transform:translate(0,0)}}.wg{animation:flap .5s step-end infinite}@keyframes flap{0%{opacity:1}50%{opacity:.35}}';
  return { svg: s, css };
}

/**
 * 마무리 질감(모든 배경 공통): 깊이와 빛을 더한다. 지평선 쪽 옅은 안개, 땅 위의 햇살·달빛 얼룩, 큰 나무·집이 드리운 그림자,
 * 앞쪽(아래)으로 올수록 크고 짙은 풀·돌, 가장자리를 살짝 어둡게 하는 비네팅. 시드가 고정이라 같은 배경은 늘 같은 그림이다.
 */
function polish(bg: CardBackground): Art {
  const r = rng(900 + bg.length * 7 + bg.charCodeAt(0));
  const cfg = {
    night: { haze: '#8d93e8', hazeA: 0.1, patch: '#8fa0ff', patchA: 0.07, blade: ['#2f3f78', '#46579a', '#27346a'], stone: '#4a5288', vign: '#050818', glow: '#ffd98a' },
    city: { haze: '#ffc9a0', hazeA: 0.14, patch: '#ffe0b0', patchA: 0.08, blade: ['#4a5075', '#5d6490', '#383d5e'], stone: '#6a7096', vign: '#120d24', glow: '#ffd166' },
    christmas: { haze: '#dff0ff', hazeA: 0.2, patch: '#ffffff', patchA: 0.14, blade: ['#dbe8f7', '#f4f9ff', '#b3c7e2'], stone: '#a8bad6', vign: '#0a1030', glow: '#ffe9a8' },
    forest: { haze: '#e8f6d8', hazeA: 0.22, patch: '#fffbd0', patchA: 0.16, blade: ['#7fd070', '#a3e48a', '#3f8a46'], stone: '#8f9a96', vign: '#0b2412', glow: '#fff6a0' },
  }[bg];
  let out = `<defs><linearGradient id="pzhaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cfg.haze}" stop-opacity="0"/><stop offset="1" stop-color="${cfg.haze}" stop-opacity="1"/></linearGradient><radialGradient id="pzvig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="${cfg.vign}" stop-opacity="0"/><stop offset="1" stop-color="${cfg.vign}" stop-opacity=".5"/></radialGradient></defs>`;
  // 지평선 안개
  out += rc(0, HORIZON - 26, ART_W, 30, 'url(#pzhaze)', ` fill-opacity="${cfg.hazeA * 2.4}"`);
  // 땅 위의 빛 얼룩(부드러운 타원)
  for (let i = 0; i < 12; i++)
    out += `<ellipse cx="${n1(r() * ART_W)}" cy="${n1(HORIZON + 14 + r() * (ART_H - HORIZON - 24))}" rx="${n1(18 + r() * 34)}" ry="${n1(3 + r() * 5)}" fill="${cfg.patch}" fill-opacity="${cfg.patchA}"/>`;
  // 가까워질수록 큰 풀 뭉치와 돌(앞쪽일수록 짙고 크다)
  for (let i = 0; i < 46; i++) {
    const y = HORIZON + 20 + r() * (ART_H - HORIZON - 24);
    const k = 0.8 + ((y - HORIZON) / (ART_H - HORIZON)) * 1.4;
    const x = r() * ART_W;
    out +=
      rc(x, y - 4 * k, 1.2, 4 * k, cfg.blade[0] as string) +
      rc(x + 1.8 * k, y - 5.6 * k, 1.2, 5.6 * k, cfg.blade[1] as string) +
      rc(x - 1.8 * k, y - 3 * k, 1.2, 3 * k, cfg.blade[2] as string) +
      rc(x + 3.6 * k, y - 3.4 * k, 1.2, 3.4 * k, cfg.blade[0] as string);
  }
  for (let i = 0; i < 9; i++) {
    const y = HORIZON + 24 + r() * (ART_H - HORIZON - 34);
    const k = 0.8 + ((y - HORIZON) / (ART_H - HORIZON)) * 0.9;
    const x = 10 + r() * (ART_W - 20);
    out += `<ellipse cx="${n1(x)}" cy="${n1(y + 1)}" rx="${n1(5 * k)}" ry="${n1(1.6 * k)}" fill="#000" fill-opacity=".18"/><ellipse cx="${n1(x)}" cy="${n1(y - 1)}" rx="${n1(4 * k)}" ry="${n1(2.6 * k)}" fill="${cfg.stone}"/><ellipse cx="${n1(x - k)}" cy="${n1(y - 2)}" rx="${n1(2 * k)}" ry="${n1(1 * k)}" fill="#fff" fill-opacity=".25"/>`;
  }
  // 앞쪽 가장자리의 큰 풀(아래 모서리)
  for (let i = 0; i < 26; i++) {
    const x = i < 13 ? r() * 90 : ART_W - r() * 90;
    const h = 8 + r() * 12;
    out += poly(
      [
        [x - 1.6, ART_H],
        [x + (r() - 0.5) * 6, ART_H - h],
        [x + 1.6, ART_H],
      ],
      i % 3 ? (cfg.blade[2] as string) : (cfg.blade[0] as string),
    );
  }
  // 반짝이(이슬·눈·불꽃 가루)
  for (let i = 0; i < 16; i++) out += rc(r() * ART_W, HORIZON + 6 + r() * (ART_H - HORIZON - 12), 1.3, 1.3, cfg.glow, ` class="${i % 2 ? 'tw1' : 'tw2'}"`);
  // 가장자리 어둡게(비네팅)
  out += rc(0, 0, ART_W, ART_H, 'url(#pzvig)');
  return { svg: out, css: '' };
}

/** 연못(물가) 자리: 마당 뒤쪽 오른쪽. 물에 사는 동물은 이 안에서 헤엄치고 땅 동물은 피해 다닌다. */
export const POND = { cx: 470, cy: 164, rx: 80, ry: 19 } as const;

/** 물 색: [가장자리 얕은 물, 깊은 물, 물가 둑] */
export const WATER_COLORS: Record<CardBackground, readonly [string, string, string]> = {
  night: ['#3a5aa0', '#1d3066', '#3a4a7a'],
  city: ['#5b9bc8', '#2f6494', '#7a80a4'],
  christmas: ['#3f7db0', '#1f4f80', '#f2f7ff'],
  forest: ['#58b4e4', '#2f82b4', '#8a6a44'],
};

/** 연못 그림: 둑 → 물(가장자리 밝게, 가운데 깊게) → 하늘빛 반사 → 번지는 물결 → 갈대·수련(배경마다 다르게) */
function pondArt(bg: CardBackground): Art {
  const { cx, cy, rx, ry } = POND;
  const [shallow, deep, bank] = WATER_COLORS[bg];
  const r = rng(77 + bg.length);
  let s = `<defs><radialGradient id="pdw" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="${deep}"/><stop offset="1" stop-color="${shallow}"/></radialGradient></defs>`;
  // 둑(바깥 두께) + 그림자
  s += `<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx + 6}" ry="${ry + 4}" fill="#000" fill-opacity=".2"/>`;
  s += `<ellipse cx="${cx}" cy="${cy + 1}" rx="${rx + 5}" ry="${ry + 3}" fill="${bank}"/>`;
  if (bg === 'christmas') s += `<ellipse cx="${cx}" cy="${cy + 1}" rx="${rx + 5}" ry="${ry + 3}" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-opacity=".8"/>`;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#pdw)"/>`;
  // 반사: 달·해·가로등 빛이 물 위에 길게 떨어진다
  const refl: Record<CardBackground, [string, number]> = { night: ['#fff1c0', 0.5], city: ['#ffd9a0', 0.4], christmas: ['#e6f2ff', 0.45], forest: ['#fff7c0', 0.45] };
  const [rc0, ra] = refl[bg];
  for (let i = 0; i < 5; i++) s += rc(cx - 22 + i * 3, cy - ry * 0.55 + i * 5.4, 44 - i * 6, 1.6, rc0, ` fill-opacity="${ra - i * 0.07}" class="${i % 2 ? 'tw1' : 'tw2'}"`);
  s += `<ellipse cx="${cx - rx * 0.35}" cy="${cy - ry * 0.4}" rx="${rx * 0.4}" ry="${ry * 0.18}" fill="#ffffff" fill-opacity=".14"/>`;
  // 물결: 천천히 번졌다 사라지는 고리
  for (let i = 0; i < 4; i++)
    s += `<ellipse class="rpl" style="animation-delay:-${n1(i * 1.1)}s" cx="${n1(cx - rx * 0.5 + r() * rx)}" cy="${n1(cy - ry * 0.3 + r() * ry * 0.7)}" rx="10" ry="2.6" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width=".8"/>`;
  // 물가 장식
  if (bg === 'forest' || bg === 'night') {
    for (let i = 0; i < 7; i++) {
      const gx = cx - rx - 2 + r() * (rx * 2 + 4);
      const gy = cy + ry * Math.sqrt(Math.max(0, 1 - ((gx - cx) / (rx + 5)) ** 2)) + 1;
      if (r() < 0.5) continue;
      s += rc(gx, gy - 11, 1.2, 11, bg === 'night' ? '#4a6aa0' : '#4f9a52') + rc(gx + 2, gy - 8, 1.2, 8, bg === 'night' ? '#3a5a90' : '#3f8a46') + rc(gx - 1, gy - 12, 3.4, 4, '#8a5a3a');
    }
    for (let i = 0; i < 4; i++)
      s +=
        `<ellipse cx="${n1(cx - rx * 0.7 + r() * rx * 1.4)}" cy="${n1(cy + ry * 0.45 + r() * 3)}" rx="6" ry="2.2" fill="${bg === 'night' ? '#2d6a6a' : '#3fa05a'}"/>` +
        (i % 2 ? '' : ci(cx - rx * 0.7 + r() * rx * 1.4, cy + ry * 0.4, 1.4, '#ffd0ec'));
  }
  if (bg === 'city') for (let i = 0; i < 7; i++) s += rc(cx - rx - 4 + i * (rx / 3), cy + ry + 2, 7, 3, '#6a7096') + rc(cx - rx - 4 + i * (rx / 3), cy + ry + 2, 7, 1, '#9aa0c8');
  return { svg: s, css: '.rpl{transform-box:fill-box;transform-origin:center;animation:rpl 4.4s ease-out infinite;opacity:0}@keyframes rpl{0%{opacity:.7;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}' };
}

/** 물에 사는 동물(연못에서 헤엄친다) */
export const AQUATIC = new Set<string>([
  'smallfish',
  'seahorse',
  'squid',
  'pufferfish',
  'clownfish',
  'shrimp',
  'stingray',
  'dumbo',
  'jellyfish',
  'lionfish',
  'anglerfish',
  'dolphin',
  'shark',
  'manta',
  'narwhal',
  'bluering',
  'axolotl',
  'whale',
  'kraken',
  'seadragon',
  'orca',
  'leviathan',
  'hippocampus',
  'aspidochelon',
  'megalodon',
  'ammonite',
  'crayfish',
  'turtle',
  'duck',
  'penguin',
  'seal',
  'sealion',
  'walrus',
]);

/** 배경 이름 → 그림 */
export function partyArt(bg: CardBackground): Art {
  const base = ((): Art => {
    switch (bg) {
      case 'city':
        return cityArt();
      case 'christmas':
        return christmasArt();
      case 'forest':
        return forestArt();
      default:
        return nightArt();
    }
  })();
  const top = polish(bg);
  const pond = pondArt(bg);
  return { svg: base.svg + top.svg + pond.svg, css: base.css + top.css + pond.css };
}
