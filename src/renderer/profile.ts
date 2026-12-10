/**
 * GitHub 프로필 꾸미기 창: 카드 종류(한 마리·여러 마리)와 배경, 동물을 직접 골라 보며 위 미리보기로 확인하고, 저장하면 반영한다.
 * 고르는 동안은 아무것도 저장되지 않고 미리보기만 바뀐다(메인이 같은 카드 그리기로 SVG 를 만들어 준다).
 * 배경은 사 두어야 저장할 수 있다. 실제 저장·검증은 메인과 서버가 다시 한다.
 */
import type { Lang } from '../shared/i18n.js';
import { startUiLocalization } from './dom-i18n.js';
import { BACKGROUND_NAMES, CARD_BACKGROUNDS, DEFAULT_BACKGROUND, type BackgroundsView, type CardBackground } from '../shared/card-scenes.js';
import type { CardMode } from '../shared/profile-card.js';

interface PetRow {
  id: string;
  species: string;
  speciesName: string;
  name: string;
  level: number;
  active: boolean;
}

interface ProfileView {
  mode: CardMode;
  background: CardBackground;
  party: string[];
  species: string;
  pets: PetRow[];
  speciesOptions: { id: string; name: string }[];
  suggested: string[];
  max: number;
  bg: BackgroundsView;
  saved?: boolean;
}

interface Draft {
  mode: CardMode;
  background: CardBackground;
  party: string[];
  species: string;
}

interface ProfileApi {
  lang?(): Promise<Lang>;
  get(): Promise<ProfileView>;
  preview(draft: Draft): Promise<string>;
  buyBackground(bg: CardBackground): Promise<ProfileView>;
  save(draft: Draft): Promise<ProfileView>;
  close(): void;
}

declare global {
  interface Window {
    profileApi: ProfileApi;
  }
}

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

let view: ProfileView | null = null;
let draft: Draft = { mode: 'single', background: DEFAULT_BACKGROUND, party: [], species: 'current' };
/** 마지막으로 저장된 모습(바뀐 게 있는지 알려 주려고) */
let baseline = '';
let pendingBuy: CardBackground | null = null;
let previewTimer: ReturnType<typeof setTimeout> | undefined;
let previewSeq = 0;

const key = (d: Draft): string => JSON.stringify([d.mode, d.background, d.mode === 'party' ? d.party : [], d.mode === 'single' ? d.species : '']);
const dirty = (): boolean => key(draft) !== baseline;

function setView(v: ProfileView, keepDraft: boolean): void {
  view = v;
  if (!keepDraft) {
    draft = { mode: v.mode, background: v.background, party: [...v.party], species: v.species };
    baseline = key(draft);
  } else if (v.saved) {
    baseline = key(draft);
  }
  // 가진 동물이 사라졌으면(판매 등) 파티·종 선택에서 뺀다
  const ids = new Set(v.pets.map((p) => p.id));
  draft.party = draft.party.filter((id) => ids.has(id));
  if (draft.species !== 'current' && !v.speciesOptions.some((s) => s.id === draft.species)) draft.species = 'current';
}

function renderModes(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('#modes button')) b.setAttribute('aria-pressed', String(b.dataset['mode'] === draft.mode));
  $('mode-hint').textContent = draft.mode === 'party' ? '여러 마리가 마당에서 돌아다니며 자고, 먹고, 놀고, 각자 고유 행동도 해요.' : '내가 고른 동물 한 마리가 장면 속을 돌아다니고, 아래에 레벨과 기록이 붙어요.';
  $('single-box').hidden = draft.mode !== 'single';
  $('party-box').hidden = draft.mode !== 'party';
}

function renderBackgrounds(): void {
  const v = view;
  const box = $('bgs');
  box.textContent = '';
  const owned = new Set<CardBackground>([DEFAULT_BACKGROUND, ...(v?.bg.owned ?? [])]);
  for (const id of CARD_BACKGROUNDS) {
    const b = document.createElement('button');
    b.type = 'button';
    const name = document.createElement('span');
    name.className = 'label';
    name.textContent = BACKGROUND_NAMES[id];
    const note = document.createElement('span');
    note.className = 'label';
    note.textContent = id === DEFAULT_BACKGROUND ? '기본' : owned.has(id) ? '내 배경' : `🪙 ${v?.bg.price ?? 500}`;
    b.append(name, note);
    b.setAttribute('aria-pressed', String(draft.background === id));
    if (!owned.has(id)) b.setAttribute('aria-disabled', 'true');
    b.addEventListener('click', () => {
      draft.background = id;
      // 아직 없는 배경이면 사겠냐고 묻는다(고른 채 미리 볼 수는 있다)
      pendingBuy = owned.has(id) ? null : id;
      renderAll();
    });
    box.append(b);
  }
  $('bg-coins').textContent = v?.bg.loggedIn ? `🪙 ${v.bg.coins.toLocaleString()}` : (v?.bg.message ?? '');
  $('bg-confirm').hidden = pendingBuy === null;
  $('bg-confirm-text').textContent = pendingBuy ? `${BACKGROUND_NAMES[pendingBuy]} · 🪙 ${v?.bg.price ?? 500}` : '';
}

function renderSpecies(): void {
  const box = $('species');
  box.textContent = '';
  const opts = [{ id: 'current', name: '지금 키우는 동물' }, ...(view?.speciesOptions ?? [])];
  for (const o of opts) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = o.name;
    b.setAttribute('aria-pressed', String(draft.species === o.id));
    b.addEventListener('click', () => {
      draft.species = o.id;
      renderAll();
    });
    box.append(b);
  }
}

function renderParty(): void {
  const box = $('pets');
  box.textContent = '';
  const max = view?.max ?? 20;
  $('party-count').textContent = `(${draft.party.length}/${max})`;
  for (const p of view?.pets ?? []) {
    const on = draft.party.includes(p.id);
    const b = document.createElement('button');
    b.type = 'button';
    const l1 = document.createElement('span');
    l1.className = 'label';
    l1.textContent = p.name || p.speciesName;
    const l2 = document.createElement('span');
    l2.className = 'label';
    l2.textContent = `LV${p.level} · ${p.speciesName}${p.active ? ' · 키우는 중' : ''}`;
    b.append(l1, l2);
    b.setAttribute('aria-pressed', String(on));
    if (!on && draft.party.length >= max) b.setAttribute('aria-disabled', 'true');
    b.addEventListener('click', () => {
      if (on) draft.party = draft.party.filter((id) => id !== p.id);
      else if (draft.party.length < max) draft.party = [...draft.party, p.id];
      else $('msg').textContent = `최대 ${max}마리까지 넣을 수 있어요`;
      renderAll();
    });
    box.append(b);
  }
}

function renderFooter(): void {
  const d = dirty();
  $<HTMLButtonElement>('save').disabled = !d;
  $('status').textContent = d ? '저장 전 미리보기예요. 저장하면 프로필에 반영돼요' : '지금 저장된 모습이에요';
}

function schedulePreview(): void {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(async () => {
    const seq = ++previewSeq;
    const svg = await window.profileApi.preview(draft);
    if (seq !== previewSeq) return;
    $<HTMLImageElement>('preview').src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, 120);
}

function renderAll(): void {
  renderModes();
  renderBackgrounds();
  renderSpecies();
  renderParty();
  renderFooter();
  schedulePreview();
}

async function confirmBuy(): Promise<void> {
  const id = pendingBuy;
  pendingBuy = null;
  if (!id) return;
  const v = await window.profileApi.buyBackground(id);
  setView(v, true);
  $('msg').textContent = v.bg.message;
  renderAll();
}

async function save(): Promise<void> {
  $('msg').textContent = '저장하는 중…';
  const v = await window.profileApi.save(draft);
  setView(v, true);
  $('msg').textContent = v.bg.message;
  renderAll();
}

for (const b of document.querySelectorAll<HTMLButtonElement>('#modes button')) {
  b.addEventListener('click', () => {
    draft.mode = b.dataset['mode'] as CardMode;
    // 파티를 처음 고르면 키우던 동물들로 미리 채워 준다
    if (draft.mode === 'party' && draft.party.length === 0 && view) draft.party = [...view.suggested];
    renderAll();
  });
}
$('party-suggest').addEventListener('click', () => {
  if (view) draft.party = [...view.suggested];
  renderAll();
});
$('party-clear').addEventListener('click', () => {
  draft.party = [];
  renderAll();
});
$('bg-buy').addEventListener('click', () => void confirmBuy());
$('bg-cancel').addEventListener('click', () => {
  pendingBuy = null;
  renderAll();
});
$('save').addEventListener('click', () => void save());
$('close').addEventListener('click', () => window.profileApi.close());
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.profileApi.close();
});

void startUiLocalization(window.profileApi.lang?.bind(window.profileApi));
void window.profileApi.get().then((v) => {
  setView(v, false);
  renderAll();
});
