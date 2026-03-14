-- ─── Migration: add is_locked to snapshots ───────────────────────────────────
--
-- Adds a boolean column to track snapshots that have been locked due to a
-- plan downgrade (Pro → Free).  A locked snapshot remains visible to the user
-- but cannot be switched to, renamed, or used in any flow that requires an
-- active snapshot.  It can be deleted.
--
-- is_active already has a specific meaning ("currently selected") and must NOT
-- be repurposed for the locked state.

alter table public.snapshots
  add column if not exists is_locked boolean not null default false;

-- ─── handle_plan_downgrade ───────────────────────────────────────────────────
--
-- Called when a user's plan changes from Pro to Free.
-- 1. Keeps the currently active snapshot unlocked and active.
-- 2. If no snapshot is active, promotes the most-recently-updated one.
-- 3. Locks all other snapshots for that user.

create or replace function public.handle_plan_downgrade(p_user_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_keep_id uuid;
begin
  -- Prefer the snapshot that is already active
  select id into v_keep_id
  from public.snapshots
  where user_id = p_user_id
    and is_active = true
  limit 1;

  -- Fall back to most-recently-updated if no active snapshot exists
  if v_keep_id is null then
    select id into v_keep_id
    from public.snapshots
    where user_id = p_user_id
    order by updated_at desc nulls last
    limit 1;
  end if;

  -- Nothing to do if the user has no snapshots
  if v_keep_id is null then
    return;
  end if;

  -- Ensure the kept snapshot is active and unlocked
  update public.snapshots
  set is_active = true,
      is_locked = false
  where id = v_keep_id;

  -- Lock every other snapshot belonging to this user
  update public.snapshots
  set is_active = false,
      is_locked = true
  where user_id = p_user_id
    and id <> v_keep_id;
end;
$$;

-- ─── handle_plan_upgrade ─────────────────────────────────────────────────────
--
-- Called when a user's plan changes from Free to Pro.
-- Unlocks all snapshots so the user can access their prior Pro data again.

create or replace function public.handle_plan_upgrade(p_user_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.snapshots
  set is_locked = false
  where user_id = p_user_id;
end;
$$;
