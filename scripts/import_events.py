from __future__ import annotations

from pathlib import Path

from dotenv import load_dotenv
from import_common import get_optional_organizer_id, manual_upsert_by_fields, normalize_translations, run_import

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

DEFAULT_EVENT_TYPES = {
    "initiation",
    "retreat",
    "pilgrimage",
    "group_practice",
    "teaching",
}


def transform(payload: dict) -> list[dict]:
    organizer_id = get_optional_organizer_id()
    records = []

    for item in payload.get("items", []):
        event_type = item.get("event_type") or "group_practice"
        if event_type not in DEFAULT_EVENT_TYPES:
            event_type = "group_practice"

        records.append(
            {
                "organizer_id": organizer_id,
                "title": item["title"],
                "description": item.get("description") or item["title"],
                "event_date": item["event_date"],
                "location": item["location"],
                "event_type": event_type,
                "source_url": item.get("source_url"),
                "language": item.get("language") or "it",
                "translations": normalize_translations(item.get("translations")),
                "is_flagged": False,
                "is_removed": False,
                "contact_email": item.get("contact_email"),
                "contact_phone": item.get("contact_phone"),
            }
        )
    return records


def main() -> tuple[int, int]:
    if get_optional_organizer_id() is None:
        print(
            "Warning: SUPABASE_ORGANIZER_ID is not set. "
            "If community_events.organizer_id is NOT NULL in your database, these inserts will fail and be logged."
        )

    return run_import(
        script_name="import_events.py",
        source_filename="sangha_events.json",
        transform=transform,
        table="community_events",
        noun="events",
        progress_label="events",
        on_conflict="title,event_date",
        record_upsert=manual_upsert_by_fields(["title", "event_date"]),
    )


if __name__ == "__main__":
    main()
