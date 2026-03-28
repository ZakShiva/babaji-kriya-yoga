from __future__ import annotations

import json
import os
from collections.abc import Mapping
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable, Iterable, Sequence

from supabase import Client, create_client

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
ERROR_LOG = ROOT_DIR / "errors.log"
BATCH_SIZE = 100


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def load_json(filename: str) -> dict:
    path = DATA_DIR / filename
    return json.loads(path.read_text(encoding="utf-8"))


def get_supabase_client() -> Client:
    url = os.getenv("SUPABASE_URL")
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

    if not url or not service_role_key:
        raise RuntimeError(
            "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. "
            "Export both environment variables before running import scripts."
        )

    return create_client(url, service_role_key)


def append_error(script_name: str, table: str, record: dict, error: Exception) -> None:
    payload = {
        "timestamp": utc_now(),
        "script": script_name,
        "table": table,
        "error": str(error),
        "record": record,
    }
    with ERROR_LOG.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(payload, ensure_ascii=False) + "\n")


def chunked(items: Sequence[dict], batch_size: int = BATCH_SIZE) -> Iterable[Sequence[dict]]:
    for start in range(0, len(items), batch_size):
        yield items[start : start + batch_size]


def import_records(
    *,
    script_name: str,
    table: str,
    records: Sequence[dict],
    noun: str,
    on_conflict: str,
    progress_label: str,
    record_upsert: Callable[[Client, str, dict], None] | None = None,
) -> tuple[int, int]:
    client = get_supabase_client()
    inserted = 0
    failed = 0
    total = len(records)

    for batch in chunked(records):
        try:
            client.table(table).upsert(list(batch), on_conflict=on_conflict).execute()
            inserted += len(batch)
        except Exception:
            for record in batch:
                try:
                    if record_upsert:
                        record_upsert(client, table, record)
                    else:
                        client.table(table).upsert(record, on_conflict=on_conflict).execute()
                    inserted += 1
                except Exception as record_error:
                    failed += 1
                    append_error(script_name, table, record, record_error)

        print(f"Inserted {inserted}/{total} {progress_label}...")

    print(f"✅ Imported {inserted} {noun}, {failed} failed")
    return inserted, failed


def normalize_translations(value: object) -> dict:
    if isinstance(value, dict):
        return value
    return {}


def get_optional_organizer_id() -> str | None:
    value = os.getenv("SUPABASE_ORGANIZER_ID", "").strip()
    return value or None


def run_import(
    *,
    script_name: str,
    source_filename: str,
    transform: Callable[[dict], list[dict]],
    table: str,
    noun: str,
    progress_label: str,
    on_conflict: str,
    record_upsert: Callable[[Client, str, dict], None] | None = None,
) -> tuple[int, int]:
    payload = load_json(source_filename)
    records = transform(payload)
    return import_records(
        script_name=script_name,
        table=table,
        records=records,
        noun=noun,
        on_conflict=on_conflict,
        progress_label=progress_label,
        record_upsert=record_upsert,
    )


def manual_upsert_by_fields(match_fields: Sequence[str]) -> Callable[[Client, str, dict], None]:
    def runner(client: Client, table: str, record: dict) -> None:
        query = client.table(table).select("id")
        for field in match_fields:
            query = query.eq(field, record.get(field))
        result = query.limit(1).execute()

        existing = result.data[0] if result.data else None
        if existing:
            update_query = client.table(table).update(record)
            for field in match_fields:
                update_query = update_query.eq(field, record.get(field))
            update_query.execute()
            return

        client.table(table).insert(record).execute()

    return runner
