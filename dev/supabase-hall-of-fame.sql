-- היכל התהילה של "מה התו?"
-- להדביק את כל הקובץ ב-Supabase: SQL Editor → New query → Run

create table if not exists public.hall_of_fame (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nickname   text not null check (char_length(btrim(nickname)) between 2 and 14),
  avatar     text not null default '🎵' check (char_length(avatar) <= 8),
  level      int  not null default 1 check (level between 1 and 17),
  practiced  int  not null default 0 check (practiced between 0 and 100000),
  updated_at timestamptz not null default now()
);

alter table public.hall_of_fame enable row level security;

-- גישה דרך ה-API (צריך את זה כשהאפשרות Grant API access כבויה)
grant select on public.hall_of_fame to anon, authenticated;
grant insert, update on public.hall_of_fame to authenticated;

-- כולם יכולים לראות את הטבלה
create policy "everyone can read"
  on public.hall_of_fame for select
  using (true);

-- כל שחקן יכול להוסיף רק שורה אחת, של עצמו
create policy "player adds own row"
  on public.hall_of_fame for insert
  to authenticated
  with check (auth.uid() = user_id);

-- כל שחקן יכול לעדכן רק את השורה של עצמו
create policy "player updates own row"
  on public.hall_of_fame for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- אין מדיניות מחיקה: שחקנים לא יכולים למחוק שורות. את יכולה למחוק מתוך Table Editor.

-- רמה לא יורדת, והתווים שתורגלו לא קטנים, גם אם מישהו ינסה לשלוח ערך נמוך יותר
create or replace function public.hof_keep_best()
returns trigger language plpgsql as $$
begin
  new.level     := greatest(new.level, old.level);
  new.practiced := greatest(new.practiced, old.practiced);
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists hof_keep_best on public.hall_of_fame;
create trigger hof_keep_best before update on public.hall_of_fame
  for each row execute function public.hof_keep_best();
