/**
 * GitHub 프로필 카드의 "무엇을 보여 줄까": 한 마리 카드(single)와 여러 마리 파티 카드(party) 중 어느 쪽인지, 파티에 넣은 개체들.
 *
 * 앱(꾸미기 창)이 고르고, 서버(set_card_layout)가 저장하고, 카드 함수(card-endpoint.ts)가 읽어 그린다.
 * 파티에는 개체 id 만 두고 레벨(경험치)은 서버가 pets 표에서 직접 읽는다 — 올리는 값을 믿지 않는다.
 * 순수 함수라서 시계·파일·화면 없이 테스트한다.
 */
import { PARTY_MAX, type PartyPet } from './card-party.js';
import { clampSize } from './card-size.js';
import type { Collection, OwnedPet } from './collection.js';
import { NO_LOOK, type PetLook } from './pet-look.js';
import { stageOf, type Stage } from './pet.js';

export const CARD_MODES = ['single', 'party'] as const;
export type CardMode = (typeof CARD_MODES)[number];
export const DEFAULT_CARD_MODE: CardMode = 'single';
export const isCardMode = (v: unknown): v is CardMode => typeof v === 'string' && (CARD_MODES as readonly string[]).includes(v);

/** 서버에 올리는 파티 한 마리: 개체 id 와 보여 주기용 값(이름·색·장식·목 장식·효과). 레벨은 올리지 않는다. */
export interface LayoutPet {
  id: string;
  name: string;
  variant: string;
  accessory: string;
  neck: string;
  effect: string;
  stage?: Stage;
  size: number;
}

/** 개체별 크기 배율 표를 안전하게: 문자열 id → 0.5~2, 1 이 아닌 것만 */
export function sanitizeSizes(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (id === '' || id.length > 64 || Object.keys(out).length >= 200) continue;
    const size = clampSize(v);
    if (size !== 1) out[id] = size;
  }
  return out;
}

/** 파티 id 목록을 안전하게: 문자열만, 중복 없이, 최대 PARTY_MAX 마리 */
export function sanitizePartyIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v === 'string' && v !== '' && v.length <= 64 && !out.includes(v)) out.push(v);
    if (out.length >= PARTY_MAX) break;
  }
  return out;
}

/** 지금 가진 동물 중 파티에 아직 있는 것만 남긴다(팔거나 조합해서 사라진 동물은 빠진다) */
export const livePartyIds = (c: Collection, ids: readonly string[]): string[] => sanitizePartyIds(ids).filter((id) => c.pets[id] !== undefined);

/** 처음 파티를 꾸밀 때 채워 주는 추천: 경험치가 높은 순으로 PARTY_MAX 마리 */
export function suggestParty(c: Collection): string[] {
  return Object.values(c.pets)
    .sort((a, b) => b.pet.xp - a.pet.xp || a.obtainedAt - b.obtainedAt)
    .slice(0, PARTY_MAX)
    .map((o) => o.id);
}

/** 개체 한 마리의 카드용 모습·이름: 지금 키우는 개체는 설정(이름·꾸미기)을, 아니면 그 개체가 마지막으로 입던 것을 쓴다. */
export function cardLookOf(o: OwnedPet, isActive: boolean, active: { look: PetLook; name: string }): { look: PetLook; name: string } {
  return isActive ? active : { look: o.look ?? NO_LOOK, name: o.name };
}

export interface PartyContext {
  collection: Collection;
  /** 지금 키우는 개체의 설정 속 모습·이름 */
  active: { look: PetLook; name: string };
  /** 개체별 크기 배율(없으면 1) */
  sizes?: Readonly<Record<string, number>>;
}

/** 이 화면에서 바로 그릴 파티 */
export function buildPartyPets(ctx: PartyContext, ids: readonly string[]): PartyPet[] {
  return livePartyIds(ctx.collection, ids).map((id) => {
    const o = ctx.collection.pets[id] as OwnedPet;
    const { look, name } = cardLookOf(o, id === ctx.collection.active, ctx.active);
    return {
      pet: o.pet,
      style: { variant: look.variant, accessory: look.accessory, neck: look.neck, effect: look.effect },
      ...(name ? { name } : {}),
      stage: stageOf(o.pet),
      size: clampSize(ctx.sizes?.[id]),
    };
  });
}

/** 서버에 올릴 파티 */
export function buildLayoutPets(ctx: PartyContext, ids: readonly string[]): LayoutPet[] {
  return livePartyIds(ctx.collection, ids).map((id) => {
    const o = ctx.collection.pets[id] as OwnedPet;
    const { look, name } = cardLookOf(o, id === ctx.collection.active, ctx.active);
    return { id, name, variant: look.variant, accessory: look.accessory, neck: look.neck, effect: look.effect, size: clampSize(ctx.sizes?.[id]) };
  });
}
