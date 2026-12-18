-- create habits and completions

create table public.habits (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid(),
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  emoji      text not null default '✨' check (char_length(emoji) between 1 and 8),
  created_at timestamptz not null default now()
);
create index habits_owner_id_idx on public.habits (owner_id, created_at);

create table public.completions (
  habit_id   bigint not null references public.habits (id) on delete cascade,
  owner_id   text not null default auth.uid(),
  day        date not null,
  created_at timestamptz not null default now(),
  primary key (habit_id, day)
);
create index completions_owner_day_idx on public.completions (owner_id, day);

alter table public.habits enable row level security;
alter table public.completions enable row level security;

-- habits: each user sees and manages only their own. A trigger below caps them at 12.
create policy "habits_select_own" on public.habits for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "habits_insert_own" on public.habits for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "habits_delete_own" on public.habits for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- completions: own rows only, and only on a habit the user owns.
create policy "completions_select_own" on public.completions for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "completions_insert_own" on public.completions for insert
  to authenticated with check (
    (select auth.uid()) = owner_id
    and habit_id in (select h.id from public.habits h where h.owner_id = (select auth.uid()))
  );
create policy "completions_delete_own" on public.completions for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Column-level insert grants: owner_id always comes from the JWT default, never the client.
grant select, delete on public.habits to authenticated;
grant insert (name, emoji) on public.habits to authenticated;
grant select, delete on public.completions to authenticated;
grant insert (habit_id, day) on public.completions to authenticated;

-- Length of each habit's run of consecutive completed days ending on p_day (0 rows if p_day is not done).
-- security invoker: RLS still limits it to the caller's own completions.
create function public.streaks_ending(p_day date)
returns table (habit_id bigint, streak integer)
language sql stable security invoker set search_path = public
as $$
  with ranked as (
    select c.habit_id, c.day,
           c.day - (row_number() over (partition by c.habit_id order by c.day))::integer as grp
    from public.completions c
    where c.day <= p_day
  )
  select r.habit_id, count(*)::integer
  from ranked r
  join ranked anchor on anchor.habit_id = r.habit_id and anchor.day = p_day and anchor.grp = r.grp
  group by r.habit_id
$$;
revoke execute on function public.streaks_ending(date) from public;
grant execute on function public.streaks_ending(date) to authenticated;

-- security invoker: the count runs under the caller's RLS, so it sees only their own habits.
create function public.enforce_habit_cap() returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  if (select count(*) from public.habits h where h.owner_id = new.owner_id) >= 12 then
    raise exception 'habit limit reached' using errcode = 'check_violation';
  end if;
  return new;
end
$$;
revoke execute on function public.enforce_habit_cap() from public;

create trigger habits_cap before insert on public.habits
  for each row execute function public.enforce_habit_cap();
