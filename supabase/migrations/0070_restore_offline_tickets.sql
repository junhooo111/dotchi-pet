-- 로그인하기 전에 로컬에 쌓아 둔 뽑기권이 로그인 때 서버 값으로 덮여 사라진 두 계정의 뽑기권을 되돌린다.
-- 근거(account_save_backups·account_saves 의 collection.json 뽑기권과 ledger):
--   ehdcjfdc  로그인 직전 로컬 23장(12-09 04:12 백업 v9), 서버에는 1장 → 로컬에만 있던 22장이 사라졌다.
--   januaryjin 로그인 직전 로컬 25장(12-10 04:25 저장본 v16), 서버에는 약 2장 → 23장이 사라졌다.
-- ledger 의 reason 허용 목록에 복구용이 없어서 'gift' 로 남긴다. 이 마이그레이션은 한 번만 적용된다.

with fix(user_id, amount) as (
  values
    ('56e30318-6590-40ca-8b58-9165c4d6c6e9'::uuid, 22),
    ('aca068d6-5b51-4f96-a968-60735ee8e9c8'::uuid, 23)
), upd as (
  update public.profiles p
     set tickets = p.tickets + f.amount
    from fix f
   where p.user_id = f.user_id
  returning f.user_id, f.amount
)
insert into public.ledger (user_id, delta, reason, currency)
select user_id, amount, 'gift', 'ticket' from upd;
