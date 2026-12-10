-- 0072: GitHub 프로필 "파티 카드" — 내가 키운 동물 여러 마리(최대 20)를 한 카드에 보여 준다
--
-- 카드는 두 종류다: 한 마리 카드(single, 기존)와 여러 마리 파티 카드(party). 고른 종류와 파티에 넣은 개체를 profiles 에 둔다.
-- 파티에는 개체 id 와 보여 주기용 값(이름·색·장식·목 장식·효과)만 올린다. 레벨(경험치)·종은 올리지 않고 공개 조회가 pets 표에서 직접 읽는다
-- (내 개체인지 서버가 확인하고, 경험치를 속여 올릴 수 없다). 꾸미기 이름은 허용 목록이 아니라 모양(영문 소문자·숫자·밑줄)만 검사한다 —
-- 새 장식이 늘 때마다 이 함수를 고치지 않기 위해서고, 카드를 그리는 쪽(card-endpoint.ts)이 허용 목록으로 다시 거른다.
-- 배경은 기존 card_extras 의 background(0055)를 한 마리·파티 카드가 함께 쓴다.

alter table public.profiles add column card_mode text not null default 'single' check (card_mode in ('single', 'party'));
alter table public.profiles add column card_party jsonb not null default '[]'::jsonb;

create function public.set_card_layout(p_mode text, p_party jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_party jsonb := '[]'::jsonb;
  e       jsonb;
  v_id    uuid;
  v_name  text;
  v_stage text;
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
    -- 내 개체만, 같은 개체는 한 번만
    if v_id = any (v_ids) then continue; end if;
    if not exists (select 1 from public.pets where id = v_id and owner_id = v_uid) then continue; end if;
    v_ids := v_ids || v_id;

    v_name := left(btrim(regexp_replace(coalesce(e ->> 'name', ''), '[[:cntrl:]<>&"]', '', 'g')), 12);
    v_stage := case when e ->> 'stage' in ('baby', 'adult', 'legend') then e ->> 'stage' else null end;
    v_party := v_party || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', v_id,
      'name', v_name,
      'variant', case when e ->> 'variant' ~ ident then e ->> 'variant' else 'default' end,
      'accessory', case when e ->> 'accessory' ~ ident then e ->> 'accessory' else 'none' end,
      'neck', case when e ->> 'neck' ~ ident then e ->> 'neck' else 'none' end,
      'effect', case when e ->> 'effect' ~ ident then e ->> 'effect' else 'none' end,
      'stage', v_stage)));
  end loop;

  update public.profiles set card_mode = p_mode, card_party = v_party where user_id = v_uid;
  if not found then raise exception 'no_profile'; end if;
end $$;

-- 공개 조회: 파티 카드를 고른 사용자면 배경과 파티(종·경험치는 pets 표의 값)를 돌려준다. 아니면 mode 만(single).
create function public.public_party_data(p_login text) returns jsonb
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
  if p.card_mode <> 'party' then return jsonb_build_object('found', true, 'mode', 'single'); end if;

  -- 파는 등으로 사라진 개체는 빠지고, 남은 개체는 올린 순서를 지킨다
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'species_id', t.species_id,
           'xp', t.xp,
           'name', x.elem ->> 'name',
           'variant', x.elem ->> 'variant',
           'accessory', x.elem ->> 'accessory',
           'neck', x.elem ->> 'neck',
           'effect', x.elem ->> 'effect',
           'stage', x.elem ->> 'stage')) order by x.ord), '[]'::jsonb)
    into v_party
    from jsonb_array_elements(p.card_party) with ordinality as x (elem, ord)
    join public.pets t on t.id = (x.elem ->> 'id')::uuid and t.owner_id = p.user_id;

  return jsonb_build_object(
    'found', true,
    'mode', 'party',
    'background', coalesce(p.card_extras ->> 'background', 'night'),
    'party', v_party);
end $$;

revoke all on function public.set_card_layout(text, jsonb) from public, anon, authenticated;
revoke all on function public.public_party_data(text) from public, anon, authenticated;
grant execute on function public.set_card_layout(text, jsonb) to authenticated;
grant execute on function public.public_party_data(text) to anon, authenticated;
