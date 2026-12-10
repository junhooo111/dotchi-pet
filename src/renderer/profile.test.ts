// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const html = fs.readFileSync(path.join(process.cwd(), 'static', 'profile.html'), 'utf8');
const body = /<body>([\s\S]*)<\/body>/.exec(html)?.[1]?.replace(/<script[\s\S]*?<\/script>/g, '') ?? '';

const el = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 160)); // 미리보기는 120ms 모아서 한 번 그린다
};
const buttons = (id: string): HTMLButtonElement[] => [...el(id).querySelectorAll('button')] as HTMLButtonElement[];

const pets = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, species: 'cat', speciesName: '고양이', name: i === 0 ? '모찌' : '', level: 50 - i, active: i === 0 }));
const bg = (over: Record<string, unknown> = {}) => ({ ok: true, message: '', loggedIn: true, coins: 900, price: 500, owned: [], selected: 'night', ...over });
const view = (over: Record<string, unknown> = {}) => ({
  mode: 'single',
  background: 'night',
  party: [],
  species: 'current',
  size: 1,
  sizes: {},
  pets: pets(25),
  speciesOptions: [{ id: 'cat', name: '고양이' }],
  suggested: pets(20).map((p) => p.id),
  max: 20,
  bg: bg(),
  ...over,
});

async function open(initial: ReturnType<typeof view>, extra: Record<string, unknown> = {}) {
  const api = {
    get: vi.fn(async () => initial),
    preview: vi.fn(async () => '<svg xmlns="http://www.w3.org/2000/svg"/>'),
    buyBackground: vi.fn(async () => view({ bg: bg({ coins: 400, owned: ['city'], message: '샀어요' }) })),
    save: vi.fn(async () => ({ ...initial, saved: true, bg: bg({ message: '저장했어요' }) })),
    close: vi.fn(),
    ...extra,
  };
  (window as unknown as { profileApi: typeof api }).profileApi = api;
  vi.resetModules();
  await import('./profile.js');
  await flush();
  return api;
}

const attached: [string, EventListenerOrEventListenerObject][] = [];
beforeEach(() => {
  const original = document.addEventListener.bind(document);
  vi.spyOn(document, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject) => {
    attached.push([type, listener]);
    original(type, listener);
  });
  document.body.innerHTML = body;
});
afterEach(() => {
  for (const [type, listener] of attached.splice(0)) document.removeEventListener(type, listener);
  vi.restoreAllMocks();
});

describe('GitHub 프로필 꾸미기 창', () => {
  it('저장된 모습으로 시작해 미리보기를 그리고, 바꾼 게 없으면 저장 버튼이 꺼져 있다', async () => {
    const api = await open(view());
    expect(api.preview).toHaveBeenCalledWith({ mode: 'single', background: 'night', party: [], species: 'current', size: 1, sizes: {} });
    expect(el<HTMLImageElement>('preview').src).toContain('data:image/svg+xml');
    expect(el<HTMLButtonElement>('save').disabled).toBe(true);
    expect(el('single-box').hidden).toBe(false);
    expect(el('party-box').hidden).toBe(true);
  });

  it('여러 마리 카드를 처음 고르면 추천 20마리로 채우고, 20마리를 넘기면 더 넣지 못한다', async () => {
    await open(view());
    document.querySelector<HTMLButtonElement>('#modes [data-mode="party"]')!.click();
    await flush();
    expect(el('party-box').hidden).toBe(false);
    expect(el('party-count').textContent).toBe('(20/20)');
    expect(el<HTMLButtonElement>('save').disabled).toBe(false);
    const extra = buttons('pets')[20]!;
    expect(extra.getAttribute('aria-disabled')).toBe('true');
    extra.click();
    expect(el('party-count').textContent).toBe('(20/20)');
    buttons('pets')[0]!.click(); // 빼면 19마리
    expect(el('party-count').textContent).toBe('(19/20)');
    el('party-clear').click();
    expect(el('party-count').textContent).toBe('(0/20)');
  });

  it('배경을 눌러 보면 미리보기에 입혀지고, 안 산 배경은 사기 확인이 뜨며 사도 저장하기 전엔 반영되지 않는다', async () => {
    const api = await open(view());
    expect(buttons('bgs').map((b) => b.textContent)).toHaveLength(4);
    buttons('bgs')[1]!.click(); // city (안 샀다)
    await flush();
    expect(api.preview).toHaveBeenLastCalledWith(expect.objectContaining({ background: 'city' }));
    expect(el('bg-confirm').hidden).toBe(false);
    el('bg-buy').click();
    await flush();
    expect(api.buyBackground).toHaveBeenCalledWith('city');
    expect(api.save).not.toHaveBeenCalled();
    expect(el('msg').textContent).toBe('샀어요');
  });

  it('저장하면 고르고 있던 종류·배경·파티를 메인에 보낸다', async () => {
    const api = await open(view({ bg: bg({ owned: ['forest'] }) }));
    buttons('bgs')[3]!.click(); // forest (내 배경)
    document.querySelector<HTMLButtonElement>('#modes [data-mode="party"]')!.click();
    await flush();
    el('save').click();
    await flush();
    expect(api.save).toHaveBeenCalledWith({ mode: 'party', background: 'forest', party: pets(20).map((p) => p.id), species: 'current', size: 1, sizes: {} });
    expect(el<HTMLButtonElement>('save').disabled).toBe(true); // 저장했으니 바뀐 게 없다
    expect(el('msg').textContent).toBe('저장했어요');
  });

  it('닫기 버튼과 Esc 로 닫는다', async () => {
    const api = await open(view());
    el('close').click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(api.close).toHaveBeenCalledTimes(2);
  });

  it('크기 막대를 움직이면 미리보기에 반영되고 저장 버튼이 켜지며, 저장할 때 같이 보낸다', async () => {
    const api = await open(view());
    const single = el<HTMLInputElement>('size-single');
    single.value = '1.5';
    single.dispatchEvent(new Event('input'));
    await flush();
    expect(el('size-single-out').textContent).toBe('×1.5');
    expect(api.preview).toHaveBeenLastCalledWith(expect.objectContaining({ size: 1.5 }));
    expect(el<HTMLButtonElement>('save').disabled).toBe(false);
    el('size-single-reset').click();
    await flush();
    expect(el<HTMLButtonElement>('save').disabled).toBe(true);
  });

  it('여러 마리 카드에서는 마리마다, 또는 모두 한 번에 크기를 바꾼다', async () => {
    const api = await open(view());
    document.querySelector<HTMLButtonElement>('#modes [data-mode="party"]')!.click();
    await flush();
    const rows = [...el('size-list').querySelectorAll<HTMLInputElement>('input')];
    expect(rows).toHaveLength(20);
    rows[1]!.value = '0.6';
    rows[1]!.dispatchEvent(new Event('input'));
    await flush();
    expect(api.preview).toHaveBeenLastCalledWith(expect.objectContaining({ sizes: { p1: 0.6 } }));
    const all = el<HTMLInputElement>('size-all');
    all.value = '1.25';
    all.dispatchEvent(new Event('input'));
    await flush();
    const last = api.preview.mock.calls[api.preview.mock.calls.length - 1]![0] as { sizes: Record<string, number> };
    expect(Object.values(last.sizes)).toHaveLength(20);
    expect(new Set(Object.values(last.sizes))).toEqual(new Set([1.25]));
  });
});
