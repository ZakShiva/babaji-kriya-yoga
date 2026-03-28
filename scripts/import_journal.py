from __future__ import annotations

from pathlib import Path

from dotenv import load_dotenv
from import_common import manual_upsert_by_fields, normalize_translations, run_import

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def transform(payload: dict) -> list[dict]:
    records = []
    for item in payload.get("items", []):
        records.append(
            {
                "title": item["title"],
                "author": item.get("author"),
                "content": item.get("content") or item["title"],
                "category": item.get("category") or "journal",
                "min_initiation_level": item.get("min_initiation_level", 0),
                "is_teacher_only": item.get("is_teacher_only", False),
                "language": item.get("language") or "it",
                "translations": normalize_translations(item.get("translations")),
                "source_url": item.get("source_url"),
            }
        )
    return records


def main() -> tuple[int, int]:
    return run_import(
        script_name="import_journal.py",
        source_filename="journal_articles.json",
        transform=transform,
        table="library_documents",
        noun="journal articles",
        progress_label="journal articles",
        on_conflict="title",
        record_upsert=manual_upsert_by_fields(["title"]),
    )


if __name__ == "__main__":
    main()
