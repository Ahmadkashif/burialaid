-- Which version of our rules a family was first saved under. Everyone already here was saved under the first.
alter table family add column rules integer not null default 1;
