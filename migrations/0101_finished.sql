-- When a family was first finished: somebody closed it, or marked a claim as sent or answered. The mark stays when that is taken back. Only an owner can delete a family that has it.
alter table family add column finished_at text;
-- 'closed' or 'sent', to say why.
alter table family add column finished_as text;
create trigger family_finished after update of closed, doc on family
when new.finished_at is null and (new.closed = 1 or exists (select 1 from json_each(new.doc, '$.claims')) or exists (select 1 from json_each(new.doc, '$.outcomes'))) begin
  update family set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), finished_as = case when new.closed = 1 then 'closed' else 'sent' end where id = new.id;
end;
create trigger family_added_finished after insert on family
when new.closed = 1 or exists (select 1 from json_each(new.doc, '$.claims')) or exists (select 1 from json_each(new.doc, '$.outcomes')) begin
  update family set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), finished_as = case when new.closed = 1 then 'closed' else 'sent' end where id = new.id;
end;

-- The version that Undo took back, for a family that was finished once.
create table family_undone (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  family_id text not null references family(id) on delete cascade,
  number integer not null,
  doc text not null,
  -- The change that was taken back, and who had made it and when.
  what text not null,
  made_by text not null,
  made_at text not null,
  user_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index family_undone_family on family_undone (family_id, number);

-- Families finished before this change. A claim can show in the family now or in an older version. A family that was closed and opened again is known only by its name in the history.
update family set finished_as = 'closed', finished_at = coalesce(
  (select min(a.at) from audit a where a.workspace_id = family.workspace_id and a.action = 'family.closed' and a.subject = family.name),
  case when closed = 1 then updated_at end);
update family set finished_as = 'sent', finished_at = updated_at where finished_at is null and (
  exists (select 1 from json_each(family.doc, '$.claims')) or exists (select 1 from json_each(family.doc, '$.outcomes'))
  or exists (select 1 from family_before b where b.family_id = family.id and (exists (select 1 from json_each(b.doc, '$.claims')) or exists (select 1 from json_each(b.doc, '$.outcomes')))));
update family set finished_as = null where finished_at is null;
