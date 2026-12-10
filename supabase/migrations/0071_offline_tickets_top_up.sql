-- 0070 복구를 로컬 뽑기권 전체(서버에 있던 몫 포함)로 맞추고(ehdcjfdc 1+23, januaryjin 2+25), 사과 보상으로 둘에게 10장씩 더한다.
--   ehdcjfdc   0070 이후 23장 → +1(복구 보정) +10(보상) = +11
--   januaryjin 0070 이후 25장 → +2(복구 보정) +10(보상) = +12
-- ledger 사유는 허용 목록에 복구용이 없어 'gift'. 이 마이그레이션은 한 번만 적용된다.

with fix(user_id, amount) as (
  values
    ('56e30318-6590-40ca-8b58-9165c4d6c6e9'::uuid, 11),
    ('aca068d6-5b51-4f96-a968-60735ee8e9c8'::uuid, 12)
), upd as (
  update public.profiles p
     set tickets = p.tickets + f.amount
    from fix f
   where p.user_id = f.user_id
  returning f.user_id, f.amount
)
insert into public.ledger (user_id, delta, reason, currency)
select user_id, amount, 'gift', 'ticket' from upd;
