-- 0073: 프로필 카드 속 동물 크기 조절 — 한 마리 카드는 profiles.card_size, 여러 마리 카드는 파티 항목마다 size(배율 0.5~2)
--
-- set_card_layout 에 p_size 를 더한다(옛 두 인자 함수는 지운다). 크기는 보여 주기용 값이라 범위만 맞춘다.
-- 공개 조회 public_party_data 는 한 마리 카드에도 size 를 돌려주고, 파티 항목에도 size 를 싣는다.

alter table public.profiles add column card_size numeric not null default 1 check (card_size between 0.5 and 2);

drop function public.set_card_layout(text, jsonb);

create function public.set_card_layout(p_mode text, p_party jsonb, p_size numeric default 1) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_party jsonb := '[]'::jsonb;
  e       jsonb;
  v_id    uuid;
  v_name  text;
  v_stage text;
  v_size  numeric;
  v_ids   uuid[] := '{}';
  ident   constant text := '^[a-z0-9_]{1,24}$';
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_mode is null or p_mode not in ('single', 'party') then raise exception 'invalid_mode'; end if;
  if p_party is null then p_party := '[]'::jsonb; end if;
  if jsonb_typeof(p_party) <> 'array' then raise exception 'invalid_party'; end if;
  if jsonb_array_length(p_party) > 20 then raise exception 'too_many_pets'; end if;

  for e in select * from jsonb_array_elements(p_party) loop
    if jsonb_typeof(e) <> 'object' then continue; end if;
    begin
      v_id := (e ->> 'id')::uuid;
    exception when others then
      continue;
    end;
    if v_id = any (v_ids) then continue; end if;
    if not exists (select 1 from public.pets where id = v_id and owner_id = v_uid) then continue; end if;
    v_ids := v_ids || v_id;

    v_name := left(btrim(regexp_replace(coalesce(e ->> 'name', ''), '[[:cntrl:]<>&"]', '', 'g')), 12);
    v_stage := case when e ->> 'stage' in ('baby', 'adult', 'legend') then e ->> 'stage' else null end;
    v_size := case when e ->> 'size' ~ '^[0-9]{1,2}(\.[0-9]{1,3})?$' then least(2, greatest(0.5, (e ->> 'size')::numeric)) else 1 end;
    v_party := v_party || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', v_id,
      'name', v_name,
      'variant', case when e ->> 'variant' ~ ident then e ->> 'variant' else 'default' end,
      'accessory', case when e ->> 'accessory' ~ ident then e ->> 'accessory' else 'none' end,
      'neck', case when e ->> 'neck' ~ ident then e ->> 'neck' else 'none' end,
      'effect', case when e ->> 'effect' ~ ident then e ->> 'effect' else 'none' end,
      'stage', v_stage,
      'size', v_size)));
  end loop;

  update public.profiles
     set card_mode = p_mode, card_party = v_party, card_size = least(2, greatest(0.5, coalesce(p_size, 1)))
   where user_id = v_uid;
  if not found then raise exception 'no_profile'; end if;
end $$;

create or replace function public.public_party_data(p_login text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p       public.profiles;
  v_party jsonb;
begin
  if p_login is null or p_login !~ '^[A-Za-z0-9-]{1,39}$' then
    return jsonb_build_object('found', false);
  end if;

  select * into p
    from public.profiles
   where lower(github_login) = lower(p_login) and show_in_ranking
   order by created_at desc
   limit 1;
  if not found then return jsonb_build_object('found', false); end if;
  if p.card_mode <> 'party' then return jsonb_build_object('found', true, 'mode', 'single', 'size', p.card_size); end if;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'species_id', t.species_id,
           'xp', t.xp,
           'name', x.elem ->> 'name',
           'variant', x.elem ->> 'variant',
           'accessory', x.elem ->> 'accessory',
           'neck', x.elem ->> 'neck',
           'effect', x.elem ->> 'effect',
           'stage', x.elem ->> 'stage',
           'size', x.elem -> 'size')) order by x.ord), '[]'::jsonb)
    into v_party
    from jsonb_array_elements(p.card_party) with ordinality as x (elem, ord)
    join public.pets t on t.id = (x.elem ->> 'id')::uuid and t.owner_id = p.user_id;

  return jsonb_build_object(
    'found', true,
    'mode', 'party',
    'size', p.card_size,
    'background', coalesce(p.card_extras ->> 'background', 'night'),
    'party', v_party);
end $$;

revoke all on function public.set_card_layout(text, jsonb, numeric) from public, anon, authenticated;
grant execute on function public.set_card_layout(text, jsonb, numeric) to authenticated;
