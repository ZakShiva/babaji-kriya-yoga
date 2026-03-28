from __future__ import annotations

from pathlib import Path

from dotenv import load_dotenv
from import_common import normalize_translations, run_import

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def transform(payload: dict) -> list[dict]:
    records = []
    for item in payload.get("items", []):
        records.append(
            {
                "name": item["name"],
                "bio": item["bio"],
                "teachings": item["teachings"],
                "birth_date": item.get("birth_date"),
                "commemoration_date": item.get("commemoration_date"),
                "photo_url": item.get("photo_url"),
                "translations": normalize_translations(item.get("translations")),
            }
        )
    return records


def main() -> tuple[int, int]:
    return run_import(
        script_name="import_siddha.py",
        source_filename="siddha_masters.json",
        transform=transform,
        table="siddha_masters",
        noun="siddha masters",
        progress_label="siddha masters",
        on_conflict="name",
    )


if __name__ == "__main__":
    main()
