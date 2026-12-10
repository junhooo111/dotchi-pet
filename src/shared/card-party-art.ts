/**
 * 파티 카드의 배경 그림: 프로필에 오래 걸어 두는 얼굴이라 장면마다 겹겹의 풍경(하늘·먼 산·마을/숲·땅)과 작은 움직임(별·눈·반딧불·구름·나비)을 넣는다.
 * 모두 SVG 도형이고 자바스크립트 없이 CSS 애니메이션만 쓴다(<img> 로 걸어도 재생된다). 무작위처럼 보이는 배치는 시드 고정이라 같은 카드는 늘 같은 그림이다.
 * 좌표: 가로 600 × 세로 250(아래 정보줄 위). 땅은 y=100 부터이고 펫은 그 위를 걷는다.
 */
import type { CardBackground } from './card-scenes.js';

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
  const pine = (x: number, y: number, k: number): string =>
    rc(x - 1.5 * k, y, 3 * k, 8 * k, '#2a2230') +
    [0, 1, 2, 3]
      .map((j) =>
        poly(
          [
            [x - (14 - j * 2.6) * k, y - j * 8 * k + 2],
            [x, y - j * 8 * k - 16 * k],
            [x + (14 - j * 2.6) * k, y - j * 8 * k + 2],
          ],
          j % 2 ? '#1f4a55' : '#1a3f4a',
        ),
      )
      .join('');
  [12, 62, 196, 296, 372, 478, 568].forEach((x, i) => {
    s += pine(x, HORIZON + 1, i % 2 ? 0.9 : 1.1);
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
  const fir = (x: number, base: number, k: number): string =>
    rc(x - 1.5 * k, base - 2, 3 * k, 6 * k, '#4a3030') +
    [0, 1, 2, 3]
      .map(
        (j) =>
          poly(
            [
              [x - (13 - j * 2.4) * k, base - j * 7.5 * k],
              [x, base - j * 7.5 * k - 15 * k],
              [x + (13 - j * 2.4) * k, base - j * 7.5 * k],
            ],
            '#1f5a45',
          ) +
          poly(
            [
              [x - (8 - j * 1.6) * k, base - j * 7.5 * k - 6 * k],
              [x, base - j * 7.5 * k - 15 * k],
              [x + (8 - j * 1.6) * k, base - j * 7.5 * k - 6 * k],
            ],
            '#e8f1fb',
          ),
      )
      .join('');
  [20, 52, 150, 246, 340, 420, 590].forEach((x, i) => {
    s += fir(x, HORIZON + 2, 0.85 + (i % 3) * 0.2);
  });
  // 눈밭: 푸른 그림자 둔덕과 반짝임
  s += rc(0, HORIZON, ART_W, ART_H - HORIZON, 'url(#xgr)') + rc(0, HORIZON, ART_W, 2, '#ffffff');
  for (let i = 0; i < 26; i++) {
    const y = HORIZON + 10 + r() * (ART_H - HORIZON - 18);
    s += `<ellipse cx="${n1(r() * ART_W)}" cy="${n1(y)}" rx="${n1(14 + r() * 24)}" ry="${n1(2 + r() * 3)}" fill="#9db6d8" fill-opacity=".28"/>`;
  }
  for (let i = 0; i < 40; i++) s += rc(r() * ART_W, HORIZON + 6 + r() * (ART_H - HORIZON - 10), 1.4, 1.4, '#ffffff', i % 3 === 0 ? ' class="tw1"' : i % 3 === 1 ? ' class="tw2"' : '');
  // 장식 트리(왼쪽 뒤): 별·구슬·전구와 선물
  const tx = 36;
  const tb = HORIZON + 24;
  s += rc(tx - 3, tb - 4, 6, 10, '#6a4a34');
  [0, 1, 2, 3, 4].forEach((j) => {
    s += poly(
      [
        [tx - (24 - j * 4), tb - j * 14],
        [tx, tb - j * 14 - 22],
        [tx + (24 - j * 4), tb - j * 14],
      ],
      j % 2 ? '#2b7a52' : '#237048',
    );
  });
  s += poly(
    [
      [tx, tb - 98],
      [tx + 3, tb - 91],
      [tx + 10, tb - 91],
      [tx + 4, tb - 86],
      [tx + 6, tb - 79],
      [tx, tb - 83],
      [tx - 6, tb - 79],
      [tx - 4, tb - 86],
      [tx - 10, tb - 91],
      [tx - 3, tb - 91],
    ],
    '#ffe066',
    ' class="tw1"',
  );
  const orn: [number, number, string][] = [
    [-10, -10, '#ff5d6c'],
    [8, -16, '#4fc3f7'],
    [-4, -30, '#ffe066'],
    [10, -38, '#ff5d6c'],
    [-8, -48, '#b57cf5'],
    [3, -60, '#ff9f43'],
    [-3, -72, '#4fc3f7'],
  ];
  orn.forEach(([dx, dy, c], i) => {
    s += ci(tx + dx, tb + dy, 2.4, c, i % 2 ? ' class="tw2"' : ' class="tw1"');
  });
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
  // 내리는 눈
  for (let i = 0; i < 44; i++)
    s += `<rect class="sn sn${i % 4}" x="${n1(r() * ART_W)}" y="-6" width="${i % 5 === 0 ? 2.4 : 1.6}" height="${i % 5 === 0 ? 2.4 : 1.6}" fill="#ffffff" style="animation-delay:-${n1(r() * 9)}s"/>`;
  s += rc(0, ART_H - 5, ART_W, 5, '#8fa6c8', ' fill-opacity=".45"');
  const css =
    '.sn{animation:snow 7s linear infinite}.sn1{animation-duration:9s}.sn2{animation-duration:6s}.sn3{animation-duration:11s}@keyframes snow{0%{transform:translate(0,0)}50%{transform:translate(-8px,128px)}100%{transform:translate(6px,262px)}}.fxup2{animation:smoke 3s ease-out infinite}@keyframes smoke{0%{opacity:0;transform:translate(0,4px)}30%{opacity:1}100%{opacity:0;transform:translate(6px,-12px)}}';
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
  const crown = (x: number, base: number, k: number, c1: string, c2: string, c3: string): string =>
    ci(x - 11 * k, base - 22 * k, 11 * k, c1) + ci(x + 10 * k, base - 24 * k, 12 * k, c1) + ci(x, base - 34 * k, 13 * k, c2) + ci(x - 4 * k, base - 38 * k, 6 * k, c3) + ci(x + 9 * k, base - 30 * k, 4 * k, c3);
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 68 + r() * 14;
    s += rc(x - 2, HORIZON - 12, 4, 16, '#4a6a52') + crown(x, HORIZON - 2, 0.7, '#3f8f5a', '#4fa468', '#68bf7e');
  }
  // 앞쪽 큰 나무(뿌리 근처가 펫 뒤로 오게)
  const bigTree = (x: number, k: number): string =>
    poly(
      [
        [x - 6 * k, HORIZON + 14],
        [x - 3 * k, HORIZON - 30],
        [x + 3 * k, HORIZON - 30],
        [x + 6 * k, HORIZON + 14],
      ],
      '#6a4a2e',
    ) +
    rc(x - 1 * k, HORIZON - 26, 1.6, 36, '#52361f') +
    crown(x, HORIZON - 26, 1.5 * k, '#2c7a48', '#379a58', '#5bbd78');
  s += bigTree(38, 1) + bigTree(222, 0.9) + bigTree(404, 1) + bigTree(578, 0.9);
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

/** 배경 이름 → 그림 */
export function partyArt(bg: CardBackground): Art {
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
}
