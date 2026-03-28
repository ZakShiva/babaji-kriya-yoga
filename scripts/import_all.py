from __future__ import annotations

from pathlib import Path

from dotenv import load_dotenv
from import_events import main as import_events
from import_journal import main as import_journal
from import_siddha import main as import_siddha

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def main() -> None:
    print("Starting Supabase import...")
    import_siddha()
    import_journal()
    import_events()
    print("All imports completed.")


if __name__ == "__main__":
    main()
