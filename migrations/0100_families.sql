-- One family the funeral home is helping. `doc` holds the answers, the bill, the payments and the claims as JSON.
create table family (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  died text not null,
  state text not null,
  closed integer not null default 0,
  version integer not null default 1,
  doc text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index family_workspace on family (workspace_id, closed, created_at);

-- How a family looked before each change, so that any change can be undone.
create table family_before (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  family_id text not null references family(id) on delete cascade,
  number integer not null,
  doc text not null,
  what text not null,
  user_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index family_before_family on family_before (family_id, number);

-- What a family wrote back through their private link.
create table family_message (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  family_id text not null references family(id) on delete cascade,
  text text not null,
  read_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index family_message_family on family_message (family_id, created_at);

-- The funeral home's own details, printed on every form. One row for each workspace, with the workspace's id.
create table home (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  doc text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
