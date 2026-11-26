begin;

drop trigger if exists prevent_nonempty_skill_category_delete_trigger
  on public.skill_categories;

drop function if exists public.prevent_nonempty_skill_category_delete();

commit;
