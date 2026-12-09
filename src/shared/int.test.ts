import { describe, expect, it } from 'vitest';
import { toInt } from './int.js';

describe('toInt (Electron 창 좌표용 정수)', () => {
  it('반올림한 정수를 돌려준다', () => {
    expect(toInt(3.4)).toBe(3);
    expect(toInt(3.5)).toBe(4);
    expect(toInt(-7.6)).toBe(-8);
  });
  it('-0 이 되는 값(-0.5 이상 0 미만)은 +0 으로 돌려준다', () => {
    expect(Object.is(Math.round(-0.3), -0)).toBe(true); // 그냥 반올림하면 -0 이라 Electron 이 거부한다
    expect(Object.is(toInt(-0.3), 0)).toBe(true);
    expect(Object.is(toInt(-0), 0)).toBe(true);
  });
  it('NaN·무한대는 0 으로 돌려준다', () => {
    expect(toInt(NaN)).toBe(0);
    expect(toInt(Infinity)).toBe(0);
    expect(toInt(-Infinity)).toBe(0);
  });
});
