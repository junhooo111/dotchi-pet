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
/** 펫 몸에 덧칠하는 물색의 투명도: 늘 두르고 다니므로 펫이 또렷이 보이게 옅다 */
const TINT_ALPHA = { top: 0.14, bottom: 0.3 } as const;
/**
 * 어항 없이 몸에만 두르는 물: 그려 둔 펫 픽셀 위에만 옅은 물색을 덧칠하고(source-atop), 몸에서 작은 거품이 올라온다.
 * 반드시 펫을 그린 직후, 다른 효과(하트·말풍선 등)를 그리기 전에 부른다.
 */
export function drawBubble(ctx: CanvasRenderingContext2D, fig: Figure, _pad: number, now: number): void {
  const w = fig.x1 - fig.x0;
  const h = fig.y1 - fig.y0;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop'; // 펫(이미 그려진 픽셀)에만
  const grad = ctx.createLinearGradient(0, fig.y0, 0, fig.y1);
  grad.addColorStop(0, `rgba(${WATER_RGB}, ${TINT_ALPHA.top})`);
  grad.addColorStop(1, `rgba(${WATER_RGB}, ${TINT_ALPHA.bottom})`);
  ctx.fillStyle = grad;
  for (let x = Math.floor(fig.x0); x < fig.x1; x += 4) {
    const top = fig.y0 + h * 0.18 + waveHeight(x - fig.x0, now); // 물결치는 수면: 머리 끝은 물 밖으로 살짝 나온다
    ctx.fillRect(x, top, 4, fig.y1 - top);
  }
  ctx.restore();

  // 몸에서 올라오는 작은 거품
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const period = 2_200 + i * 380;
    const t = ((now + i * 600) % period) / period;
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.sin(Math.PI * t) * 0.7})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(fig.x0 + w * (0.25 + 0.5 * ((i * 0.37) % 1)) + Math.sin(i * 2.3 + now / 700) * 3, fig.y1 - t * (h + 14), 1.5 + (i % 2), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
