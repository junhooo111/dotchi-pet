/** 물에서 사는 동물이 늘 두르는 물(어항 모양 없이 몸에만). 펫 창 캔버스에 그린다. */
import { WATER_RGB, waveHeight } from '../shared/water.js';

export interface Figure {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 몸 둘레 여백(그림 칸 수): 어항 모양이 없으니 0 */
export const BUBBLE_PAD_CELLS = 0;
/** 펫 몸에 덧칠하는 물색의 투명도 */
const TINT_ALPHA = { top: 0.12, bottom: 0.24 } as const;
/** 펫 뒤·옆으로 번지는 물(테두리 없는 물 덩어리)의 투명도: 수면은 옅고 아래로 갈수록 짙다 */
const BODY_ALPHA = { top: 0.22, bottom: 0.42 } as const;
/** 물이 몸 옆으로 번지는 폭(px) */
const SIDE = 8;

/**
 * 어항 없이 두르는 물: 펫 몸에 물색을 덧칠하고(source-atop), 몸 뒤·옆으로 테두리 없는 물이 번지며(destination-over),
 * 물결치는 밝은 수면선과 올라오는 작은 거품이 있다. 머리 끝은 수면 위로 나온다.
 * 반드시 펫을 그린 직후, 다른 효과(하트·말풍선 등)를 그리기 전에 부른다.
 */
export function drawBubble(ctx: CanvasRenderingContext2D, fig: Figure, _pad: number, now: number): void {
  const w = fig.x1 - fig.x0;
  const h = fig.y1 - fig.y0;
  const surface = fig.y0 + h * 0.2;
  // 물 덩어리가 좌우로 출렁인다: 양옆 끝이 엇갈려 늘었다 줄고, 수면이 한쪽으로 기울었다 돌아온다
  const sway = Math.sin(now / 700) * 3;
  const left = Math.floor(fig.x0) - SIDE + Math.round(sway);
  const right = Math.ceil(fig.x1) + SIDE - Math.round(sway);
  const cx = (fig.x0 + fig.x1) / 2;
  const slosh = Math.sin(now / 1100) * 4;
  const surfaceAt = (x: number): number => surface + waveHeight(x - left, now) * 1.8 + ((x - cx) / Math.max(1, w)) * slosh;
  const gradient = (a: { top: number; bottom: number }): CanvasGradient => {
    const grad = ctx.createLinearGradient(0, surface, 0, fig.y1);
    grad.addColorStop(0, `rgba(${WATER_RGB}, ${a.top})`);
    grad.addColorStop(1, `rgba(${WATER_RGB}, ${a.bottom})`);
    return grad;
  };
  const fill = (a: { top: number; bottom: number }, x0: number, x1: number): void => {
    ctx.fillStyle = gradient(a);
    for (let x = x0; x < x1; x += 4) {
      const top = surfaceAt(x);
      ctx.fillRect(x, top, 4, fig.y1 - top);
    }
  };

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop'; // 펫(이미 그려진 픽셀)에만
  fill(TINT_ALPHA, Math.floor(fig.x0), Math.ceil(fig.x1));
  ctx.globalCompositeOperation = 'destination-over'; // 펫 뒤·옆으로 번지는 물
  fill(BODY_ALPHA, left, right);
  ctx.restore();

  // 밝은 수면선과 몸에서 올라오는 작은 거품
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  for (let x = left; x < right; x += 4) ctx.fillRect(x, Math.round(surfaceAt(x)) - 1, 4, 2);
  for (let i = 0; i < 4; i++) {
    const period = 2_200 + i * 380;
    const t = ((now + i * 600) % period) / period;
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.sin(Math.PI * t) * 0.8})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(fig.x0 + w * (0.25 + 0.5 * ((i * 0.37) % 1)) + Math.sin(i * 2.3 + now / 700) * 3, fig.y1 - t * (fig.y1 - surface), 1.5 + (i % 2), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
