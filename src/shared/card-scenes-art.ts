/**
 * 한 마리 카드 배경(card-scenes.ts)의 "뒤 풍경": 하늘 그라데이션·별·달·먼 산·마을·나무 숲·땅의 결과 풀·꽃·반딧불.
 * 장면의 소품(계단·집·가게·이글루·통나무…)과 펫의 길은 card-scenes.ts 가 그대로 정하고, 여기는 그 뒤와 바닥만 촘촘하게 그린다.
 * 좌표: 가로 420 × 세로 120(아래 정보줄 위). 땅(펫이 걷는 줄)은 y=100. 모두 시드 고정이라 같은 카드는 늘 같은 그림이다.
 */
import { ci, lin, n1, poly, rad, rc, ridge, rng, star, type Art } from './card-party-art.js';

const W = 420;
const GROUND = 100;
const STRIP = 120;

/** 땅 바닥(펫이 걷는 띠): 그라데이션 + 윗줄 빛 + 풀잎 + 꽃/돌 */
function groundBand(r: () => number, grad: string, top: string, blade: [string, string, string], dots: readonly string[], dotCount: number): string {
  let s = rc(0, GROUND + 1, W, STRIP - GROUND - 1, `url(#${grad})`) + rc(0, GROUND + 1, W, 1.5, top);
  for (let i = 0; i < 70; i++) {
    const x = r() * W;
    const y = GROUND + 4 + r() * 14;
    const k = 0.7 + ((y - GROUND) / 18) * 0.7;
    s += rc(x, y - 3 * k, 1, 3 * k, blade[0]) + rc(x + 1.8 * k, y - 4 * k, 1, 4 * k, blade[1]) + rc(x - 1.8 * k, y - 2 * k, 1, 2 * k, blade[2]);
  }
  for (let i = 0; i < dotCount; i++) s += rc(r() * W, GROUND + 5 + r() * 12, 1.6, 1.6, dots[i % dots.length] as string);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------------
export function nightBackdrop(): Art {
  const r = rng(101);
  let s = `<defs>${lin('bnsky', [
    [0, '#0d1030'],
    [0.6, '#25296a'],
    [1, '#5b4a90'],
  ])}${lin('bngr', [
    [0, '#34447f'],
    [1, '#1b2656'],
  ])}${rad('bnmoon', '#fff1c0', 0.5)}</defs>`;
  s += rc(0, 0, W, GROUND + 1, 'url(#bnsky)');
  for (let i = 0; i < 52; i++) s += star(r() * W, r() * 56, i % 9 === 0, i % 4 === 0 ? '#ffe9a8' : i % 3 === 0 ? '#bcb0ff' : '#ffffff', i % 5 === 0 ? 'tw1' : i % 7 === 0 ? 'tw2' : '');
  // 달: 번짐 + 본체 + 분화구
  s += ci(262, 28, 34, 'url(#bnmoon)') + ci(262, 28, 10, '#fff1c0') + ci(259, 25, 2.4, '#e6d49c') + ci(265, 31, 1.8, '#e6d49c');
  // 먼 산, 낮은 언덕, 멀리 보이는 작은 집들
  s += ridge(r, 74, 24, '#1a1f52') + ridge(r, 84, 14, '#222a62');
  (
    [
      [14, 20],
      [58, 16],
      [214, 18],
      [300, 16],
      [402, 18],
    ] as const
  ).forEach(([x, w], i) => {
    const y = GROUND - 12;
    s +=
      rc(x, y, w, 12, '#2a2c62') +
      poly(
        [
          [x - 2, y],
          [x + w / 2, y - 8],
          [x + w + 2, y],
        ],
        '#3a3070',
      ) +
      rc(x + 4, y + 4, 4, 4, '#ffd166', i % 2 ? ' class="tw1"' : '');
  });
  // 먼 소나무
  const pine = (x: number, k: number): string =>
    rc(x - 1, GROUND - 4, 2, 5, '#2a2230') +
    [0, 1, 2]
      .map((j) =>
        poly(
          [
            [x - (9 - j * 2) * k, GROUND - 3 - j * 6 * k],
            [x, GROUND - 14 * k - j * 6 * k],
            [x + (9 - j * 2) * k, GROUND - 3 - j * 6 * k],
          ],
          j % 2 ? '#1f4a55' : '#1a3f4a',
        ),
      )
      .join('');
  [4, 44, 118, 196, 262, 372, 414].forEach((x, i) => {
    s += pine(x, i % 2 ? 0.9 : 1.1);
  });
  s += groundBand(r, 'bngr', '#5a74b8', ['#5b7bc0', '#6f8fd4', '#4c6aae'], ['#ff9fd0', '#ffe27a', '#e8eaff', '#b69cff'], 22);
  // 반딧불
  for (let i = 0; i < 9; i++) s += `<circle class="ff ff${i % 3}" cx="${n1(r() * W)}" cy="${n1(GROUND - 30 + r() * 44)}" r="1.2" fill="#fff6a0" style="animation-delay:${n1(r() * 4)}s"/>`;
  const css =
    '.ff{animation:ffl 4s ease-in-out infinite}.ff1{animation-duration:5.2s}.ff2{animation-duration:3.4s}@keyframes ffl{0%{opacity:0;transform:translate(0,0)}35%{opacity:1}70%{opacity:.8;transform:translate(8px,-6px)}100%{opacity:0;transform:translate(14px,-2px)}}';
  return { svg: s, css };
}

// ---------------------------------------------------------------------------------------------------------------------
export function cityBackdrop(): Art {
  const r = rng(113);
  let s = `<defs>${lin('bcsky', [
    [0, '#1c2250'],
    [0.5, '#6b4f93'],
    [0.85, '#e0856e'],
    [1, '#ffc58a'],
  ])}${rad('bcsun', '#ffd9a0', 0.7)}</defs>`;
  s += rc(0, 0, W, GROUND + 1, 'url(#bcsky)');
  for (let i = 0; i < 16; i++) s += star(r() * W, r() * 34, false, '#ffffff', i % 4 === 0 ? 'tw1' : '');
  s += ci(330, 86, 44, 'url(#bcsun)') + ci(330, 88, 12, '#ffe2b0');
  // 구름
  const cloud = (x: number, y: number, w: number, c: string, cls: string): string => `<g class="${cls}">${rc(x, y, w, 3, c)}${rc(x + 6, y - 2, w * 0.6, 2, c)}${rc(x + w * 0.3, y + 3, w * 0.5, 2, c)}</g>`;
  s += cloud(30, 26, 52, '#f2a9a0', 'bcl1') + cloud(180, 40, 64, '#e8929a', 'bcl2') + cloud(320, 20, 44, '#f6b8a0', 'bcl1');
  // 먼 스카이라인(밝고 창 적음) → 가까운 스카이라인(어둡고 불 켜진 창)
  const skyline = (seed: number, base: number, wMin: number, wMax: number, hMin: number, hMax: number, body: string, win: string, density: number, lit: boolean): string => {
    const q = rng(seed);
    let out = '';
    for (let x = -4; x < W;) {
      const w = wMin + q() * (wMax - wMin);
      const h = hMin + q() * (hMax - hMin);
      const y = base - h;
      out += rc(x, y, w, h + 2, body);
      if (q() < 0.3) out += rc(x + w / 2 - 0.6, y - 8, 1.2, 8, body) + (lit ? ci(x + w / 2, y - 8, 1.3, '#ff5050', ' class="tw1"') : '');
      for (let wy = y + 4; wy < base - 3; wy += 6) for (let wx = x + 3; wx < x + w - 4; wx += 5) if (q() < density) out += rc(wx, wy, 2.4, 3, win, lit && q() < 0.1 ? ' class="tw2"' : '');
      x += w + 1 + q() * 2;
    }
    return out;
  };
  s += skyline(7, GROUND + 1, 14, 26, 22, 52, '#4a4778', '#8a82b8', 0.22, false);
  s += skyline(11, GROUND + 2, 18, 32, 14, 36, '#2c2d57', '#ffd166', 0.5, true);
  const css = '.bcl1{animation:bcld 40s linear infinite}.bcl2{animation:bcld 60s linear infinite}@keyframes bcld{0%{transform:translate(-40px,0)}100%{transform:translate(90px,0)}}';
  return { svg: s, css };
}

// ---------------------------------------------------------------------------------------------------------------------
export function christmasBackdrop(): Art {
  const r = rng(127);
  let s = `<defs>${lin('bxsky', [
    [0, '#0a1230'],
    [0.55, '#1b3a72'],
    [1, '#4a76ae'],
  ])}${lin('bxgr', [
    [0, '#f4f8ff'],
    [0.6, '#d6e3f4'],
    [1, '#b9cbe6'],
  ])}${rad('bxmoon', '#e6f2ff', 0.5)}</defs>`;
  s += rc(0, 0, W, GROUND + 1, 'url(#bxsky)');
  for (let i = 0; i < 44; i++) s += star(r() * W, r() * 52, i % 10 === 0, i % 4 === 0 ? '#ffe9a8' : '#ffffff', i % 5 === 0 ? 'tw1' : i % 7 === 0 ? 'tw2' : '');
  s += `<g class="tw2"><polygon points="0,38 70,22 160,34 250,16 340,30 420,14 420,36 340,48 250,32 160,50 70,40 0,56" fill="#5cf0b0" fill-opacity=".1"/></g>`;
  s += ci(W - 40, 26, 30, 'url(#bxmoon)') + ci(W - 40, 26, 9, '#eef6ff') + ci(W - 43, 24, 2, '#cfe0f2');
  // 눈 덮인 먼 산(흰 봉우리)과 부드러운 언덕
  const peaks: [number, number][] = [
    [-10, 80],
    [40, 46],
    [100, 76],
    [160, 40],
    [230, 78],
    [290, 48],
    [350, 80],
    [410, 44],
    [440, 82],
  ];
  s += poly([...peaks, [440, GROUND + 1], [-10, GROUND + 1]], '#3b5c92');
  peaks.forEach(([x, y], i) => {
    if (i % 2 === 1)
      s += poly(
        [
          [x - 11, y + 11],
          [x, y],
          [x + 11, y + 11],
          [x + 5, y + 8],
          [x, y + 13],
          [x - 6, y + 8],
        ],
        '#f2f7ff',
      );
  });
  s += ridge(r, 84, 12, '#cfdcf0') + ridge(r, 90, 7, '#e4edf8');
  // 눈 쌓인 전나무
  const fir = (x: number, k: number): string =>
    rc(x - 1, GROUND - 3, 2, 4, '#4a3030') +
    [0, 1, 2]
      .map(
        (j) =>
          poly(
            [
              [x - (10 - j * 2) * k, GROUND - 3 - j * 6 * k],
              [x, GROUND - 14 * k - j * 6 * k],
              [x + (10 - j * 2) * k, GROUND - 3 - j * 6 * k],
            ],
            '#1f5a45',
          ) +
          poly(
            [
              [x - (6 - j * 1.4) * k, GROUND - 7 - j * 6 * k],
              [x, GROUND - 14 * k - j * 6 * k],
              [x + (6 - j * 1.4) * k, GROUND - 7 - j * 6 * k],
            ],
            '#e8f1fb',
          ),
      )
      .join('');
  [10, 48, 108, 232, 280, 408].forEach((x, i) => {
    s += fir(x, 0.8 + (i % 3) * 0.18);
  });
  // 눈밭: 푸른 그림자 둔덕, 반짝임
  s += rc(0, GROUND + 1, W, STRIP - GROUND - 1, 'url(#bxgr)') + rc(0, GROUND + 1, W, 2, '#ffffff');
  for (let i = 0; i < 10; i++) s += `<ellipse cx="${n1(r() * W)}" cy="${n1(GROUND + 7 + r() * 11)}" rx="${n1(10 + r() * 18)}" ry="${n1(1.4 + r() * 1.6)}" fill="#9db6d8" fill-opacity=".3"/>`;
  for (let i = 0; i < 22; i++) s += rc(r() * W, GROUND + 4 + r() * 14, 1.3, 1.3, '#ffffff', i % 3 === 0 ? ' class="tw1"' : i % 3 === 1 ? ' class="tw2"' : '');
  return { svg: s, css: '' };
}

// ---------------------------------------------------------------------------------------------------------------------
export function forestBackdrop(): Art {
  const r = rng(139);
  let s = `<defs>${lin('bfsky', [
    [0, '#081a1a'],
    [0.6, '#12352e'],
    [1, '#2a5a44'],
  ])}${lin('bfgr', [
    [0, '#2f5a3a'],
    [1, '#183326'],
  ])}${rad('bfmoon', '#f4f0c0', 0.45)}</defs>`;
  s += rc(0, 0, W, GROUND + 1, 'url(#bfsky)');
  for (let i = 0; i < 26; i++) s += star(r() * W, r() * 40, i % 9 === 0, '#9fd8b4', i % 5 === 0 ? 'tw1' : i % 7 === 0 ? 'tw2' : '');
  s += ci(250, 24, 28, 'url(#bfmoon)') + ci(250, 24, 9, '#f4f0c0') + ci(247, 21, 1.8, '#d8d4a0');
  // 겹겹의 숲 능선과 그 위의 둥근 나무 머리
  s += ridge(r, 72, 18, '#12302a') + ridge(r, 82, 14, '#173828');
  for (let i = 0; i < 10; i++) {
    const x = 12 + i * 42 + r() * 12;
    s += rc(x - 1.5, GROUND - 26, 3, 28, '#10241f') + ci(x, GROUND - 32, 11, '#173828') + ci(x - 7, GROUND - 26, 7, '#1d4a32') + ci(x + 7, GROUND - 27, 8, '#1d4a32');
  }
  // 안개: 낮게 깔려 천천히 흐른다
  s += `<g class="bmist"><rect x="-20" y="78" width="140" height="6" fill="#9fd8b4" fill-opacity=".08"/><rect x="200" y="86" width="180" height="5" fill="#9fd8b4" fill-opacity=".07"/></g>`;
  s += groundBand(r, 'bfgr', '#4a8a5a', ['#4a8a5a', '#5aa86a', '#2d5a3c'], ['#ffe27a', '#ffffff', '#ff9fd0', '#c9a3ff'], 18);
  // 고사리와 이끼 돌
  for (let i = 0; i < 5; i++) {
    const x = 20 + r() * 380;
    s += poly(
      [
        [x, GROUND + 14],
        [x - 5, GROUND + 6],
        [x - 1, GROUND + 9],
        [x, GROUND + 3],
        [x + 1, GROUND + 9],
        [x + 5, GROUND + 6],
      ],
      '#3d7a4a',
    );
  }
  return { svg: s, css: '.bmist{animation:bmist 18s ease-in-out infinite}@keyframes bmist{0%,100%{transform:translate(0,0)}50%{transform:translate(24px,0)}}' };
}
