alter table community_events
alter column organizer_id drop not null;

create unique index if not exists library_documents_title_key
on library_documents (title);

create unique index if not exists community_events_title_event_date_key
on community_events (title, event_date);
