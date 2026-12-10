/**
 * 여러 마리 카드 배경의 나무들: 침엽수(소나무·전나무), 활엽수(둥근 나무), 장식 트리.
 * 좌표는 발 밑(base) 가운데 기준이고 k 는 크기 배율이다. 시드가 위치에서 나오므로 같은 자리의 나무는 늘 같은 모양이다.
 * 모두 "빛이 왼쪽 위에서 온다"는 한 가지 규칙을 따른다: 왼쪽은 밝고 오른쪽은 어둡고, 바닥에는 부드러운 그림자가 진다.
 */
import { ci, n1, poly, rc, rng } from './card-party-art.js';

type Pt = readonly [number, number];

export interface ConiferPalette {
  dark: string;
  mid: string;
  light: string;
  trunk: string;
  /** 있으면 가지마다 눈이 쌓인다 */
  snow?: string;
}

const shadow = (x: number, y: number, rx: number): string => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(rx * 0.22)}" fill="#000" fill-opacity=".22"/>`;

/** 침엽수: 위로 갈수록 좁아지는 늘어진 가지 층. 층마다 왼쪽 면은 밝게, 오른쪽 면은 어둡게, 가장자리는 톱니처럼 쪼갠다. */
export function conifer(x: number, base: number, k: number, p: ConiferPalette, tiers = 5): string {
  const r = rng(Math.round(x * 31 + base * 7));
  const h = 12 * k; // 한 층 높이
  const w0 = 17 * k; // 맨 아래 층 반너비
  let out = shadow(x + 3 * k, base + 1, w0 * 1.1);
  // 줄기: 아래가 약간 넓고 오른쪽이 어둡다
  out +=
    poly(
      [
        [x - 2.4 * k, base + 1],
        [x - 1.4 * k, base - 12 * k],
        [x + 1.4 * k, base - 12 * k],
        [x + 2.4 * k, base + 1],
      ],
      p.trunk,
    ) + rc(x + 0.4 * k, base - 12 * k, 1 * k, 13 * k, '#000', ' fill-opacity=".25"');
  for (let j = 0; j < tiers; j++) {
    const yb = base - 6 * k - j * h * 0.78; // 이 층의 아래 선
    const hw = w0 * (1 - j / (tiers + 0.6));
    const top = yb - h * 1.25;
    // 늘어진 아래 가장자리: 톱니 모양의 점들
    const teeth = Math.max(4, Math.round(hw / (2.6 * k)));
    const edge: Pt[] = [];
    for (let t = 0; t <= teeth; t++) {
      const f = t / teeth;
      const dx = -hw + 2 * hw * f;
      const droop = Math.sin(f * Math.PI) * 2.2 * k + (t % 2 ? 2.4 * k : 0) + r() * 0.8 * k;
      edge.push([x + dx, yb + droop]);
    }
    out += poly([[x, top], ...edge], p.mid);
    // 어두운 오른쪽 면
    out += poly([[x, top], ...edge.filter((e) => e[0] >= x), [x, yb + 1.5 * k]], p.dark);
    // 밝은 왼쪽 면: 위쪽 가장자리를 따라 가는 띠
    out += poly(
      [
        [x, top],
        [x - hw * 0.62, yb - h * 0.18],
        [x - hw * 0.4, yb - h * 0.2],
        [x, top + h * 0.5],
      ],
      p.light,
      ' fill-opacity=".85"',
    );
    if (p.snow) {
      // 가지 윗면에 쌓인 눈: 위로 갈수록 넓은 두꺼운 모자 + 가장자리 덩어리
      out += poly(
        [
          [x, top],
          [x - hw * 0.5, yb - h * 0.34],
          [x - hw * 0.2, yb - h * 0.2 - 1.2 * k],
          [x, yb - h * 0.34],
          [x + hw * 0.22, yb - h * 0.2 - 1.2 * k],
          [x + hw * 0.5, yb - h * 0.34],
        ],
        p.snow,
      );
      out += ci(x - hw * 0.62, yb - h * 0.1, 1.5 * k, p.snow) + ci(x + hw * 0.7, yb - h * 0.12, 1.3 * k, p.snow);
    }
  }
  return out;
}

export interface LeafPalette {
  back: string;
  mid: string;
  front: string;
  hi: string;
  trunk: string;
  trunkDark: string;
}

/** 활엽수: 가지가 갈라지는 줄기 위에 둥근 잎덩이를 뒤→앞으로 쌓는다. 앞 덩이일수록 밝고, 왼쪽 위에 하이라이트와 잎 점이 있다. */
export function broadleaf(x: number, base: number, k: number, p: LeafPalette): string {
  const r = rng(Math.round(x * 17 + base * 13));
  const th = 26 * k; // 줄기 높이
  let out = shadow(x + 6 * k, base + 1, 24 * k);
  // 줄기: 뿌리가 퍼지고 위에서 두 갈래로 갈라진다
  out += poly(
    [
      [x - 6 * k, base + 1],
      [x - 3 * k, base - 8 * k],
      [x - 2.4 * k, base - th],
      [x + 2.4 * k, base - th],
      [x + 3 * k, base - 8 * k],
      [x + 6 * k, base + 1],
    ],
    p.trunk,
  );
  out += poly(
    [
      [x + 0.6 * k, base + 1],
      [x + 1.4 * k, base - th],
      [x + 2.4 * k, base - th],
      [x + 3 * k, base - 8 * k],
      [x + 6 * k, base + 1],
    ],
    p.trunkDark,
  );
  out += poly(
    [
      [x, base - th * 0.7],
      [x - 9 * k, base - th - 6 * k],
      [x - 7 * k, base - th - 7 * k],
      [x + 1 * k, base - th * 0.85],
    ],
    p.trunk,
  );
  out += poly(
    [
      [x, base - th * 0.7],
      [x + 9 * k, base - th - 4 * k],
      [x + 7 * k, base - th - 6 * k],
      [x - 1 * k, base - th * 0.85],
    ],
    p.trunkDark,
  );
  out += rc(x - 1.4 * k, base - 6 * k, 0.8, 3 * k, p.trunkDark) + rc(x + 0.6 * k, base - 14 * k, 0.8, 4 * k, p.trunkDark);
  // 잎덩이 배치: 가운데 큰 덩이 주변에 작은 덩이를 둘러 불규칙한 윤곽을 만든다
  const cy = base - th - 12 * k;
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.5;
    const d = (7 + r() * 5) * k;
    blobs.push([x + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.9, (8 + r() * 4) * k]);
  }
  blobs.push([x, cy, 13 * k]);
  for (const [bx, by, br] of blobs) out += ci(bx, by, br, p.back);
  for (const [bx, by, br] of blobs) out += ci(bx + 0.8 * k, by + 1 * k, br * 0.82, p.mid);
  for (const [bx, by, br] of blobs.filter((b) => b[1] < cy + 2 * k)) out += ci(bx - 1.6 * k, by - 1.8 * k, br * 0.55, p.front);
  // 하이라이트와 잎 점
  out += ci(x - 8 * k, cy - 8 * k, 3.2 * k, p.hi, ' fill-opacity=".7"') + ci(x - 2 * k, cy - 13 * k, 2.2 * k, p.hi, ' fill-opacity=".6"');
  for (let i = 0; i < 14; i++) out += rc(x + (r() - 0.5) * 30 * k, cy + (r() - 0.5) * 22 * k, 1.4, 1.4, i % 3 ? p.front : p.back);
  return out;
}

/** 장식 트리: 늘어진 침엽 층 위에 굽이치는 전구 줄, 규칙적으로 걸린 구슬, 빛나는 별 */
export function xmasTree(x: number, base: number, k: number): string {
  const pal: ConiferPalette = { dark: '#1b5a3c', mid: '#2a7a52', light: '#3fa06a', trunk: '#5a3a28' };
  let out = conifer(x, base, k, pal, 6);
  const tiers = 6;
  const h = 12 * k;
  const w0 = 17 * k;
  const bulbs = ['#ff5d6c', '#ffe066', '#4fc3f7', '#b57cf5', '#ff9f43'];
  let n = 0;
  for (let j = 0; j < tiers; j++) {
    const yb = base - 6 * k - j * h * 0.78;
    const hw = w0 * (1 - j / (tiers + 0.6)) * 0.85;
    // 굽이치는 줄: 왼쪽에서 오른쪽으로 처지는 곡선 위에 전구
    const pts: string[] = [];
    for (let s = 0; s <= 8; s++) {
      const f = s / 8;
      const px = x - hw + 2 * hw * f;
      const py = yb - h * 0.15 + Math.sin(f * Math.PI) * 3 * k;
      pts.push(`${n1(px)},${n1(py)}`);
      if (s % 2 === 1) out += ci(px, py + 0.6, 1.5 * k, bulbs[n++ % bulbs.length] as string, n % 2 ? ' class="tw1"' : ' class="tw2"');
    }
    out += `<polyline points="${pts.join(' ')}" fill="none" stroke="#ffe9a8" stroke-opacity=".55" stroke-width=".8"/>`;
  }
  // 별: 빛 번짐 + 별 모양
  const top = base - 6 * k - (tiers - 1) * h * 0.78 - h * 1.25;
  out += ci(x, top - 2 * k, 9 * k, '#ffe066', ' fill-opacity=".25" class="tw1"');
  out += poly(
    [
      [x, top - 9 * k],
      [x + 2 * k, top - 3 * k],
      [x + 8 * k, top - 3 * k],
      [x + 3.2 * k, top + 0.6 * k],
      [x + 5 * k, top + 6 * k],
      [x, top + 2.4 * k],
      [x - 5 * k, top + 6 * k],
      [x - 3.2 * k, top + 0.6 * k],
      [x - 8 * k, top - 3 * k],
      [x - 2 * k, top - 3 * k],
    ],
    '#ffe066',
    ' class="tw2"',
  );
  return out;
}
