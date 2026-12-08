-- 동물 뽑기 천장을 안내와 같게 맞춘다: 전설이 안 나온 채 49번 뽑으면 50번째 뽑기가 전설이다(전설·히든이 나오면 0).
-- 전에는 pity >= 50 이라 51번째에서야 확정이었다(안내·README·꾸미기 천장은 50번째). 함수 몸체는 0056 과 같고 확정 조건만 바뀐다.
-- 서명이 같아서 create or replace 로 충분하고 기존 grant 는 그대로 남는다.

create or replace function public.gacha_pull(p_client_version text default null, p_pack text default 'base') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid         uuid := auth.uid();
  v_cost        constant int := 3;
  v_pity_limit  constant int := 50;
  p             public.profiles;
  v_pity        int;
  v_force       boolean;
  v_sp          public.species;
  v_pet         uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  perform public._require_client(p_client_version);
  perform public._pack_check(p_pack, p_client_version);

  select * into p from public.profiles where user_id = v_uid for update;
  if not found then raise exception 'no_profile'; end if;
  if p.tickets < v_cost then raise exception 'insufficient_tickets'; end if;

  v_pity := case when p_pack = 'base' then p.pity
                 else coalesce((select n from public.pack_pity where user_id = v_uid and pack_id = p_pack and kind = 'pet'), 0) end;
  -- 천장에 닿았고 그 팩에 전설이 있으면 전설 중에서만 고른다. 아니면 그 팩 전체에서 가중치대로(히든도 천장 없이 여기서만 나온다).
  v_force := v_pity + 1 >= v_pity_limit
             and exists (select 1 from public.species where pack_id = p_pack and rarity = 'legend' and gacha_weight > 0);
  select * into v_sp
    from public.species
   where gacha_weight > 0 and pack_id = p_pack
     and (not v_force or rarity = 'legend')
   order by (-ln(1.0 - random())) / gacha_weight
   limit 1;
  if not found then raise exception 'no_species_available'; end if;

  insert into public.pets (owner_id, species_id) values (v_uid, v_sp.id) returning id into v_pet;

  update public.profiles
     set tickets = tickets - v_cost,
         pity = case when p_pack <> 'base' then pity when v_sp.rarity in ('legend', 'hidden') then 0 else pity + 1 end,
         equipped_pet_id = coalesce(equipped_pet_id, v_pet)
   where user_id = v_uid;
  if p_pack <> 'base' then
    insert into public.pack_pity (user_id, pack_id, kind, n) values (v_uid, p_pack, 'pet', case when v_sp.rarity in ('legend', 'hidden') then 0 else 1 end)
    on conflict (user_id, pack_id, kind) do update set n = case when v_sp.rarity in ('legend', 'hidden') then 0 else public.pack_pity.n + 1 end;
  end if;

  insert into public.ledger (user_id, delta, reason, ref_id, currency) values (v_uid, -v_cost, 'gacha', v_pet, 'ticket');

  return jsonb_build_object('pet_id', v_pet, 'species_id', v_sp.id, 'rarity', v_sp.rarity, 'tickets', p.tickets - v_cost, 'pack', p_pack);
end $$;
