-- 0068: 로그인 때 사라진 꾸미기 복구 (ehdcjfdc 16개, januaryjin 1개)
--
-- 원인 두 가지(둘 다 앱은 로그인 때 서버가 모르는 거래 가능 꾸미기를 로컬에서 지운다):
--  1) v0.38.0 이전: import_local_collection 이 목장식·효과·소품을 서버로 가져오지 않았다(0059 에서 고침. 하지만 0059 의 복구는 "그 종류를 서버에 하나도 안 가진" 계정만 되살려서 일부만 잃은 계정은 빠졌다).
--  2) 로그아웃한 채 로컬로 뽑은 꾸미기는 서버가 모른다. 다시 로그인하면 지워진다(앱은 v0.39.3 부터 계정과 맞춘 PC 의 로그아웃 중 뽑기를 막는다).
--
-- 복구 대상: 계정 저장분(account_saves)과 그 백업(account_save_backups) 어디에든 있었는데 지금 서버 cosmetics 에 없는 뽑기 꾸미기(cosmetic_items.gacha).
-- 2026-12-07 에 전체 계정을 조회해 이 둘만 나왔고, 두 계정 모두 꾸미기를 선물·판매한 기록이 없다(cosmetic_gifts·cosmetic_listings 0건)고 확인했다.
-- 그래서 팔거나 준 것을 되살릴 위험이 없다. 같은 조건을 다른 계정에 일반화하지 않도록 두 계정만 지정한다.

insert into public.cosmetics (user_id, kind, item_id)
select distinct s.user_id, t.k, e.item
  from (
    select user_id, data from public.account_saves
    union all
    select user_id, data from public.account_save_backups
  ) s
  cross join (values ('accessory', 'accessories'), ('variant', 'variants'), ('neck', 'necks'), ('effect', 'effects'), ('prop', 'props')) as t(k, f)
  cross join lateral jsonb_array_elements_text(
        case when jsonb_typeof(s.data -> 'files' -> 'collection.json' -> t.f) = 'array' then s.data -> 'files' -> 'collection.json' -> t.f else '[]'::jsonb end) as e(item)
  join public.cosmetic_items i on i.kind = t.k and i.item_id = e.item and i.gacha
 where s.user_id in ('56e30318-6590-40ca-8b58-9165c4d6c6e9', 'aca068d6-5b51-4f96-a968-60735ee8e9c8')
   and not exists (select 1 from public.cosmetic_gifts g where g.from_user = s.user_id and g.kind = t.k and g.item_id = e.item)
   and not exists (select 1 from public.cosmetic_listings l where l.seller_id = s.user_id and l.kind = t.k and l.item_id = e.item)
on conflict do nothing;
