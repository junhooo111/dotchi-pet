import { describe, expect, it } from 'vitest';
import { floatY, habitatOf, isWet, poolRect, submergedPx, swimPondRect, waveHeight } from './water.js';

const area = { x: 0, y: 0, width: 1920, height: 1040 };

describe('서식지', () => {
  it('물과 뭍을 오가는 종과 물과 상관없는 종을 가른다', () => {
    expect(habitatOf('turtle')).toBe('both');
    expect(habitatOf('penguin')).toBe('both');
    expect(habitatOf('cat')).toBe('land');
    expect(habitatOf('모르는 종')).toBe('land');
  });
});

describe('연못 자리', () => {
  it('작업 영역 아래쪽에 놓이고 영역 밖으로 나가지 않는다', () => {
    for (const size of [48, 96, 144]) {
      const p = poolRect(area, size);
      expect(p.y + p.height).toBe(area.y + area.height);
      expect(p.x).toBeGreaterThanOrEqual(area.x);
      expect(p.x + p.width).toBeLessThanOrEqual(area.x + area.width);
      expect(p.width).toBeGreaterThanOrEqual(Math.min(size * 6, area.width * 0.6));
      expect(p.height).toBeGreaterThan(size); // 물속에서 위아래로 움직일 깊이가 있다
    }
  });
  it('작은 화면에서도 너비가 영역의 60% 를 넘지 않는다', () => {
    const p = poolRect({ x: 0, y: 0, width: 800, height: 600 }, 96);
    expect(p.width).toBeLessThanOrEqual(480);
  });
});

describe('잠김', () => {
  const pool = poolRect(area, 96);
  it('가로 가운데가 연못 밖이면 잠기지 않는다', () => {
    expect(submergedPx(pool, 0, pool.y, 96)).toBe(0);
  });
  it('수면에 뜬 자리는 몸의 아래쪽만 잠긴다', () => {
    const y = floatY(pool, 96);
    const sub = submergedPx(pool, pool.x + 100, y, 96);
    expect(sub).toBeCloseTo(96 * 0.32, 5);
    expect(isWet(pool, pool.x + 100, y, 96)).toBe(true);
  });
  it('수면 위에 있거나 연못이 없으면 젖지 않는다', () => {
    expect(isWet(pool, pool.x + 100, pool.y - 96, 96)).toBe(false);
    expect(isWet(null, 0, 0, 96)).toBe(false);
  });
});

describe('물결', () => {
  it('높이가 좁은 범위(±4px)에서 시간에 따라 출렁인다', () => {
    const seen = new Set<number>();
    for (let t = 0; t < 4000; t += 100) {
      const h = waveHeight(50, t);
      expect(Math.abs(h)).toBeLessThanOrEqual(4);
      seen.add(Math.round(h));
    }
    expect(seen.size).toBeGreaterThan(2);
  });
});

describe('헤엄치러 갈 때만 생기는 작은 물(swimPondRect)', () => {
  const area = { x: 0, y: 0, width: 1000, height: 600 };
  it('바닥에 놓이고 고정 연못보다 훨씬 작다', () => {
    const p = swimPondRect(area, 96, 500);
    expect(p.y + p.height).toBe(600);
    expect(p.width).toBeLessThan(96 * 4);
    expect(p.width).toBeLessThan(poolRect(area, 96).width);
    expect(p.x + p.width / 2).toBe(500);
  });
  it('작업 영역 밖으로 나가지 않는다', () => {
    expect(swimPondRect(area, 96, -50).x).toBe(0);
    const right = swimPondRect(area, 96, 5000);
    expect(right.x + right.width).toBe(1000);
    expect(swimPondRect({ x: 0, y: 0, width: 100, height: 600 }, 96, 50).width).toBe(100);
  });
});
