import { describe, expect, it } from 'vitest';
import { partyArt } from './card-party-art.js';
import { CARD_BACKGROUNDS } from './card-scenes.js';

describe('partyArt', () => {
  it('배경마다 서로 다른 그림이고, 같은 배경은 늘 같은 그림이다(시드 고정)', () => {
    const svgs = CARD_BACKGROUNDS.map((b) => partyArt(b).svg);
    expect(new Set(svgs).size).toBe(CARD_BACKGROUNDS.length);
    for (const b of CARD_BACKGROUNDS) expect(partyArt(b)).toEqual(partyArt(b));
  });

  it('그림이 쓰는 그라데이션 id 는 모두 정의돼 있다', () => {
    for (const b of CARD_BACKGROUNDS) {
      const { svg } = partyArt(b);
      const used = [...svg.matchAll(/url\(#(\w+)\)/g)].map((m) => m[1]);
      for (const id of used) expect(svg).toContain(`id="${id}"`);
    }
  });

  it('움직임은 CSS 만 쓴다(스크립트 없음)', () => {
    for (const b of CARD_BACKGROUNDS) expect(partyArt(b).svg).not.toMatch(/<script|onload=/);
  });
});
