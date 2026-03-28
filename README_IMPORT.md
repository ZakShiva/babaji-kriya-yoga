# Supabase Import Scripts

These scripts load scraped JSON data from `data/` into Supabase tables.

## Installation

```bash
pip install -r requirements.txt
```

## Environment Variables

Export your Supabase credentials before running the scripts:

```bash
export SUPABASE_URL="https://rmwrutbjrvftgyrosaqa.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

Optional for events import:

```bash
export SUPABASE_ORGANIZER_ID="uuid-of-an-existing-profile"
```

`SUPABASE_ORGANIZER_ID` is optional in the scripts, but your database schema may require it if `community_events.organizer_id` is `NOT NULL`.

## Usage

Run all imports:

```bash
python3 scripts/import_all.py
```

Run individual imports:

```bash
python3 scripts/import_siddha.py
python3 scripts/import_journal.py
python3 scripts/import_events.py
```

## Expected Output

Expected source counts from the current JSON files:

- `siddha_masters`: 18 records
- `library_documents` from journal import: 513 records
- `community_events`: 104 records

Example progress output:

```text
Inserted 100/513 journal articles...
Inserted 200/513 journal articles...
✅ Imported 513 journal articles, 0 failed
```

## Duplicate Handling

- `import_siddha.py`: upsert by `name`
- `import_journal.py`: upsert by `title`
- `import_events.py`: upsert by `title,event_date`

For `upsert` to work correctly, the corresponding unique constraint or unique index must exist in Supabase.

## Error Handling

- Imports run in batches of 100 records.
- If a batch fails, the script falls back to record-by-record upserts.
- Failed records are appended to `errors.log`.
- Import continues with the remaining records.

## Troubleshooting

### Supabase connection errors

- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
- Confirm outbound network access is allowed.
- Check that the service role key belongs to the same project as the target URL.

### Duplicate handling not working

- Ensure the target table has a unique constraint matching the `on_conflict` key.
- Examples:
  - `siddha_masters(name)`
  - `library_documents(title)`
  - `community_events(title, event_date)`

### Event import failures

- If `community_events.organizer_id` is required, set `SUPABASE_ORGANIZER_ID` to a valid profile UUID before running `import_events.py`.

## Security Note

The service role key is sensitive. Do not commit it to Git, source files, or Markdown docs.
