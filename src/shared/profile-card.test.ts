import { describe, expect, it } from 'vitest';
import { PARTY_MAX } from './card-party.js';
import { buildLayoutPets, buildPartyPets, isCardMode, livePartyIds, sanitizePartyIds, sanitizeSizes, suggestParty } from './profile-card.js';
import { startCollection } from './collection.js';
import { createPet } from './pet.js';
import { NO_LOOK } from './pet-look.js';
import type { Collection, OwnedPet } from './collection.js';

const owned = (id: string, xp: number, extra: Partial<OwnedPet> = {}): OwnedPet => ({ id, pet: { ...createPet('cat', 0), xp }, name: '', locked: false, obtainedAt: xp, rewardedLevel: 0, ...extra });
const col = (list: OwnedPet[], active = ''): Collection => ({ ...startCollection(createPet('cat', 0), 0), pets: Object.fromEntries(list.map((o) => [o.id, o])), active });

describe('프로필 카드 선택', () => {
  it('카드 종류와 id 목록을 안전하게 거른다', () => {
    expect(isCardMode('party')).toBe(true);
    expect(isCardMode('grid')).toBe(false);
    expect(sanitizePartyIds(['a', 'a', '', 3, 'b'])).toEqual(['a', 'b']);
    expect(sanitizePartyIds('x')).toEqual([]);
    expect(sanitizePartyIds(Array.from({ length: 30 }, (_, i) => `p${i}`))).toHaveLength(PARTY_MAX);
  });

  it('없어진 동물은 파티에서 빠지고, 추천은 경험치 높은 순이다', () => {
    const c = col([owned('a', 10), owned('b', 500), owned('c', 90)]);
    expect(livePartyIds(c, ['a', 'zzz', 'b'])).toEqual(['a', 'b']);
    expect(suggestParty(c)).toEqual(['b', 'c', 'a']);
  });

  it('지금 키우는 동물은 설정의 모습·이름을, 나머지는 자기 모습·이름을 쓴다', () => {
    const c = col([owned('a', 10, { name: '가나' }), owned('b', 20, { name: '다라', look: { ...NO_LOOK, accessory: 'crown' } })], 'a');
    const ctx = { collection: c, active: { look: { ...NO_LOOK, variant: 'pastel' as const }, name: '모찌' } };
    const layout = buildLayoutPets(ctx, ['a', 'b']);
    expect(layout[0]).toMatchObject({ id: 'a', name: '모찌', variant: 'pastel' });
    expect(layout[1]).toMatchObject({ id: 'b', name: '다라', accessory: 'crown', variant: 'default' });
    const pets = buildPartyPets(ctx, ['b']);
    expect(pets).toHaveLength(1);
    expect(pets[0]).toMatchObject({ name: '다라', style: { accessory: 'crown' } });
    const sized = buildLayoutPets({ ...ctx, sizes: { b: 1.5 } }, ['a', 'b']);
    expect(sized.map((x) => x.size)).toEqual([1, 1.5]);
    expect(buildPartyPets({ ...ctx, sizes: { b: 9 } }, ['b'])[0]?.size).toBe(2);
    // 서버에는 레벨(경험치)을 올리지 않는다
    expect(Object.keys(layout[0]!)).not.toContain('xp');
  });

  it('크기 표는 0.5~2 로 맞추고 1 이 아닌 것만 남긴다', () => {
    expect(sanitizeSizes({ a: 1, b: 3, c: 0.7, d: 'x' })).toEqual({ b: 2, c: 0.7 });
    expect(sanitizeSizes(null)).toEqual({});
  });
});
