import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { admin, as, createDb, errorOf, givePet, signUp, type Db } from './helpers.js';

let db: Db;
beforeAll(async () => {
  db = await createDb();
}, 60_000);
afterAll(async () => {
  await db.close();
});

interface PartyData {
  found: boolean;
  mode?: string;
  size?: number;
  background?: string;
  party?: { species_id: string; xp: number; name?: string; variant?: string; accessory?: string; stage?: string; size?: number }[];
}
const layout = (user: string | null, mode: unknown, party: unknown, size: unknown = 1) =>
  as(db, user, async () => void (await db.query('select public.set_card_layout($1, $2::jsonb, $3::numeric)', [mode, JSON.stringify(party), size])));
const party = async (login: string): Promise<PartyData> => (await db.query<{ r: PartyData }>('select public.public_party_data($1) as r', [login])).rows[0]!.r;
const rank = (login: string) => admin(db, 'update public.profiles set show_in_ranking = true where github_login = $1', [login]);

describe('프로필 파티 카드 (set_card_layout / public_party_data)', () => {
  it('내 개체로 파티를 짜면 공개 조회가 종·경험치(서버 값)와 보여 주기용 값을 순서대로 돌려준다', async () => {
    const u = await signUp(db, 'party1', { github_login: 'party1' });
    await rank('party1');
    const a = await givePet(db, u, 'chick', 120);
    const b = await givePet(db, u, 'fox', 9000);
    await layout(u, 'party', [
      { id: b, name: '여우', variant: 'pastel', accessory: 'crown', neck: 'none', effect: 'none', stage: 'adult', xp: 999999 },
      { id: a, name: '', variant: 'default', accessory: 'none' },
    ]);
    const r = await party('party1');
    expect(r.mode).toBe('party');
    expect(r.background).toBe('night');
    expect(r.party?.map((p) => [p.species_id, p.xp])).toEqual([
      ['fox', 9000],
      ['chick', 120],
    ]); // 올린 xp 는 무시
    expect(r.party?.[0]).toMatchObject({ name: '여우', variant: 'pastel', accessory: 'crown', stage: 'adult' });
  });

  it('남의 개체·없는 개체·중복은 빠지고, 21마리 이상은 거절한다', async () => {
    const u = await signUp(db, 'party2', { github_login: 'party2' });
    const other = await signUp(db, 'party2b', { github_login: 'party2b' });
    await rank('party2');
    const mine = await givePet(db, u, 'cat', 10);
    const theirs = await givePet(db, other, 'dog', 10);
    await layout(u, 'party', [{ id: mine }, { id: mine }, { id: theirs }, { id: '00000000-0000-0000-0000-000000000000' }, { id: 'not-a-uuid' }, 'x']);
    expect((await party('party2')).party?.map((p) => p.species_id)).toEqual(['cat']);
    const many = Array.from({ length: 21 }, () => ({ id: mine }));
    expect(await errorOf(() => layout(u, 'party', many))).toMatch(/too_many_pets/);
  });

  it('모드가 틀리거나 비로그인이면 거절하고, 한 마리 카드(single)면 mode 만 돌려준다', async () => {
    const u = await signUp(db, 'party3', { github_login: 'party3' });
    await rank('party3');
    expect(await errorOf(() => layout(u, 'grid', []))).toMatch(/invalid_mode/);
    expect(await errorOf(() => layout(null, 'party', []))).toMatch(/permission denied/);
    await layout(u, 'single', []);
    expect(await party('party3')).toEqual({ found: true, mode: 'single', size: 1 });
  });

  it('꾸미기 이름은 모양만 검사해 이상한 값은 기본으로, 이름의 꺾쇠·제어문자는 지운다', async () => {
    const u = await signUp(db, 'party4', { github_login: 'party4' });
    await rank('party4');
    const id = await givePet(db, u, 'rabbit', 1);
    await layout(u, 'party', [{ id, name: '<b>토끼</b>&"', variant: 'Bad Value;', accessory: 'x'.repeat(40), stage: 'god' }]);
    const p = (await party('party4')).party?.[0];
    expect(p?.name).toBe('b토끼/b');
    expect(p?.variant).toBe('default');
    expect(p?.accessory).toBe('none');
    expect(p?.stage).toBeUndefined();
  });

  it('팔거나 조합해서 사라진 개체는 파티에서 빠지고, 순위 숨김 사용자는 찾지 못한다', async () => {
    const u = await signUp(db, 'party5', { github_login: 'party5' });
    await rank('party5');
    const a = await givePet(db, u, 'duck', 5);
    const b = await givePet(db, u, 'pig', 5);
    await layout(u, 'party', [{ id: a }, { id: b }]);
    await admin(db, 'delete from public.pets where id = $1', [a]);
    expect((await party('party5')).party?.map((p) => p.species_id)).toEqual(['pig']);
    await admin(db, 'update public.profiles set show_in_ranking = false where github_login = $1', ['party5']);
    expect(await party('party5')).toEqual({ found: false });
    expect(await party('no such user!')).toEqual({ found: false });
  });

  it('크기: 한 마리 카드는 card_size, 파티는 마리별 size 로 저장하고 0.5~2 로 맞춘다', async () => {
    const u = await signUp(db, 'party6', { github_login: 'party6' });
    await rank('party6');
    const a = await givePet(db, u, 'cat', 10);
    const b = await givePet(db, u, 'dog', 10);
    const c = await givePet(db, u, 'fox', 10);
    await layout(u, 'single', [], 1.5);
    expect(await party('party6')).toMatchObject({ mode: 'single', size: 1.5 });
    await layout(
      u,
      'party',
      [
        { id: a, size: 0.6 },
        { id: b, size: 9 },
        { id: c, size: 'big' },
      ],
      99,
    );
    const r = await party('party6');
    expect(r.size).toBe(2);
    expect(r.party?.map((p) => p.size)).toEqual([0.6, 2, 1]);
  });
});
