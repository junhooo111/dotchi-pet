import { describe, expect, it } from 'vitest';
import { POND } from './card-party-art.js';
import { PARTY_MAX, partyStats, renderPartyCard, type PartyPet } from './card-party.js';
import { createPet } from './pet.js';
import { DEFAULT_STYLE, SPECIES, getSpecies } from './species.js';
import { CARD_BACKGROUNDS } from './card-scenes.js';

const pets = (n: number, xp = 5000): PartyPet[] =>
  Array.from({ length: n }, (_, i) => ({
    pet: {
      ...createPet((SPECIES[i % SPECIES.length] as (typeof SPECIES)[number]).id, 0),
      xp: xp + i * 100,
    },
    style: DEFAULT_STYLE,
  }));

describe('renderPartyCard', () => {
  it('한 마리부터 최대치까지 유효한 SVG 를 만든다', () => {
    for (const n of [0, 1, 7, PARTY_MAX]) {
      const svg = renderPartyCard({ pets: pets(n) });
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
      expect(svg).toContain(`${n} pets playing together`);
    }
  });

  it('최대 마리 수를 넘기면 앞에서부터 자른다', () => {
    const svg = renderPartyCard({ pets: pets(PARTY_MAX + 5) });
    expect(svg).toContain(`${PARTY_MAX} pets playing together`);
    expect(partyStats(pets(PARTY_MAX + 5)).count).toBe(PARTY_MAX);
  });

  it('같은 입력이면 같은 카드가 나온다(시드 고정)', () => {
    expect(renderPartyCard({ pets: pets(6) })).toBe(renderPartyCard({ pets: pets(6) }));
  });

  it('마리마다 자기 시간표(트랙)와 먹기·자기·놀기 자세를 가진다', () => {
    const svg = renderPartyCard({ pets: pets(3) });
    for (const i of [0, 1, 2]) {
      expect(svg).toContain(`@keyframes t${i}k`);
      expect(svg).toMatch(new RegExp(`\\.q${i}eat[01]\\{`));
      expect(svg).toMatch(new RegExp(`\\.q${i}sleep[01]\\{`));
      expect(svg).toMatch(new RegExp(`\\.q${i}play[01]\\{`));
    }
  });

  it('keyframes 퍼센트가 거꾸로 가지 않는다', () => {
    const svg = renderPartyCard({ pets: pets(PARTY_MAX) });
    const css = svg.slice(svg.indexOf('<style>'), svg.indexOf('</style>'));
    let from = 0;
    let checked = 0;
    for (;;) {
      const at = css.indexOf('@keyframes', from);
      if (at < 0) break;
      let depth = 0;
      let end = css.indexOf('{', at);
      const open = end;
      for (; end < css.length; end++) {
        if (css[end] === '{') depth++;
        if (css[end] === '}' && --depth === 0) break;
      }
      const ps = [...css.slice(open + 1, end).matchAll(/(?<![,.\d])(-?[\d.]+)%\{/g)].map((x) => Number(x[1]));
      expect(ps.every((v) => v >= 0 && v <= 100)).toBe(true);
      expect(ps).toEqual([...ps].sort((x, y) => x - y));
      checked++;
      from = end;
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('모든 배경에서 그려지고, 움직임 줄이기 설정을 지킨다', () => {
    for (const bg of CARD_BACKGROUNDS) {
      const svg = renderPartyCard({ pets: pets(4), background: bg });
      expect(svg).toContain('prefers-reduced-motion');
      expect(svg).toContain('class="still"');
    }
  });

  it('같은 종·꾸밈은 그림 정의를 나눠 써서 크기가 마리 수에 비례해 커지지 않는다', () => {
    const one = pets(1)[0] as PartyPet;
    const many = renderPartyCard({
      pets: Array.from({ length: 10 }, () => one),
    });
    expect((many.match(/<g id="s\d+_idleA"/g) ?? []).length).toBe(1);
  });

  it('머리 위 이름표: 등급 색 알약 안에 이름, 그 위에 레벨(이름이 없으면 알약 안에 동물 이름)이 붙고, 아래 통합 레벨 칸은 없다', () => {
    const list = pets(2, 1_000_000);
    list[0] = { ...(list[0] as PartyPet), name: 'MOCHI' };
    const svg = renderPartyCard({ pets: list });
    expect(svg).toMatch(/>LV\d+</);
    // 이름을 안 지어 준 펫은 동물 이름이 들어간다
    expect(svg).toContain(`>${getSpecies((list[1] as PartyPet).pet.speciesId).name}<`);
    expect(svg).not.toMatch(/ROOKIE|VETERAN|MASTER|MYTH/);
    expect(svg).toContain('>MOCHI<');
    expect(svg).not.toContain('TOP LV');
    // 이름표는 펫(t0)과 같은 시각표를 쓰는 자기 트랙(u0)을 따라 움직인다
    expect(svg.split('class="t0"').length - 1).toBe(1);
    expect(svg.split('class="u0"').length - 1).toBe(1);
  });

  it('원근: 안쪽(위)은 작게, 바깥쪽(아래)은 크게 그리고, 걸어 다니면 발 높이에 따라 크기도 바뀐다', () => {
    const pet = { ...createPet('cat', 0), xp: 900 };
    const svg = renderPartyCard({ pets: Array.from({ length: 12 }, () => ({ pet, style: DEFAULT_STYLE })) });
    const blocks = svg.split('@keyframes ').filter((b) => /^t\d+k\{/.test(b));
    const scales = blocks.flatMap((b) => [...b.matchAll(/translate\([\d.]+px,([\d.]+)px\) scale\(([\d.]+)\)/g)].map((x) => [Number(x[1]), Number(x[2])] as const));
    expect(scales.length).toBeGreaterThan(20);
    for (const [y, sc] of scales) {
      expect(y).toBeGreaterThanOrEqual(134);
      expect(y).toBeLessThanOrEqual(236);
      expect(sc).toBeGreaterThanOrEqual(0.62);
      expect(sc).toBeLessThanOrEqual(1.3);
    }
    // 발이 낮을수록(가까울수록) 크다: y 가 큰 쪽의 배율이 크거나 같다
    const sorted = [...scales].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]![1]).toBeGreaterThanOrEqual(sorted[i - 1]![1] - 0.001);
    expect(Math.max(...scales.map((x) => x[1]))).toBeGreaterThan(Math.min(...scales.map((x) => x[1])) + 0.2);
  });

  it('마리별 크기: 크게 하면 그림이 커지고 이름표가 그 위로 올라가며, 범위를 벗어난 값은 맞춘다', () => {
    const pet = { ...createPet('cat', 0), xp: 900 };
    const base = renderPartyCard({ pets: [{ pet, style: DEFAULT_STYLE }] });
    const big = renderPartyCard({ pets: [{ pet, style: DEFAULT_STYLE, size: 2 }] });
    const small = renderPartyCard({ pets: [{ pet, style: DEFAULT_STYLE, size: 0.5 }] });
    expect(base).toContain('scale(0.75)');
    expect(big).toContain('scale(1.5)');
    expect(small).toContain('scale(0.375)');
    expect(renderPartyCard({ pets: [{ pet, style: DEFAULT_STYLE, size: 99 }] })).toBe(big);
    expect(renderPartyCard({ pets: [{ pet, style: DEFAULT_STYLE, size: Number.NaN }] })).toBe(base);
  });

  it('물에 사는 동물은 연못 안에서만, 땅 동물은 연못 밖에서만 다닌다', () => {
    const feet = (svg: string): [number, number][] =>
      svg
        .split('@keyframes ')
        .filter((b) => /^t\d+k\{/.test(b))
        .flatMap((b) => [...b.matchAll(/translate\(([\d.]+)px,([\d.]+)px\)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]));
    const fish = renderPartyCard({ pets: [{ pet: { ...createPet('clownfish', 0), xp: 900 }, style: DEFAULT_STYLE }], background: 'forest' });
    const cat = renderPartyCard({ pets: [{ pet: { ...createPet('cat', 0), xp: 900 }, style: DEFAULT_STYLE }], background: 'forest' });
    const inPond = (p: [number, number], m: number): boolean => ((p[0] - POND.cx) / (POND.rx + m)) ** 2 + ((p[1] - POND.cy) / (POND.ry + m)) ** 2 < 1;
    expect(feet(fish).length).toBeGreaterThan(3);
    for (const p of feet(fish)) expect(inPond(p, 0)).toBe(true);
    expect(feet(cat).length).toBeGreaterThan(3);
    for (const p of feet(cat)) expect(inPond(p, 0)).toBe(false);
    expect(fish).toContain('class="wrip"'); // 물에 잠긴 물결
    expect(cat).not.toContain('class="wrip"');
  });

  it('크리스마스 배경 하늘에는 산타 썰매가 오간다(움직임 줄이기에서는 숨는다)', () => {
    const svg = renderPartyCard({ pets: [], background: 'christmas' });
    expect(svg).toContain('class="slf"');
    expect(svg).toContain('class="slb"');
    expect(svg).toContain('.slf,.slb{opacity:0}');
    expect(svg).toContain('@keyframes snow'); // 배경 그림의 CSS 가 <style> 에 들어 있다
    expect(renderPartyCard({ pets: [], background: 'forest' })).not.toContain('class="slf"');
  });
});
