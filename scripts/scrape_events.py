from __future__ import annotations

import re
from datetime import datetime
from scrape_common import ScrapeResult, fetch_html, iso_now, strip_html, text_lines, write_json

EVENTS_URL = "https://www.babajiskriyayoga.net/english/events.htm"
DATE_LINE_PATTERN = re.compile(
    r"^(?P<location>.+?): (?P<month>[A-Z][a-z]+) (?P<start>\d{1,2})(?:-\d{1,2})?, (?P<year>\d{4})(?P<suffix>.*)$"
)
TYPE_MAP = {
    "first initiation": "initiation",
    "second initiation": "initiation",
    "third initiation": "initiation",
    "teacher training": "teaching",
    "gathering of initiates": "retreat",
    "retreat": "retreat",
    "pilgrimage": "pilgrimage",
    "group practice": "group_practice",
    "satsang": "teaching",
}


def normalize_event_type(title: str) -> str:
    lowered = title.lower()
    for key, value in TYPE_MAP.items():
        if key in lowered:
            return value
    return "teaching"


def parse_event_date(month: str, day: str, year: str) -> str:
    parsed = datetime.strptime(f"{month} {day} {year}", "%B %d %Y")
    return parsed.strftime("%Y-%m-%dT00:00:00")


def scrape() -> ScrapeResult:
    html = fetch_html(EVENTS_URL)
    lines = text_lines(strip_html(html))

    current_title = ""
    context_lines: list[str] = []
    items: list[dict] = []

    for line in lines:
        if line.lower().startswith("babaji's kriya yoga international event list"):
            continue

        if re.search(r"(initiation|teacher training|retreat|pilgrimage|group practice|satsang)", line, re.IGNORECASE):
            current_title = line
            context_lines = []
            continue

        match = DATE_LINE_PATTERN.match(line)
        if match and current_title:
            location = match.group("location").strip()
            event_date = parse_event_date(match.group("month"), match.group("start"), match.group("year"))
            suffix = match.group("suffix").strip(" -")
            description_bits = [part for part in context_lines[-3:] if part]
            if suffix:
                description_bits.append(suffix)

            items.append(
                {
                    "title": current_title,
                    "description": " ".join(description_bits).strip() or current_title,
                    "event_date": event_date,
                    "location": location,
                    "event_type": normalize_event_type(current_title),
                    "language": "en",
                    "translations": {},
                    "contact_email": None,
                    "contact_phone": None,
                    "source_url": EVENTS_URL,
                }
            )
            continue

        context_lines.append(line)

    payload = {
        "generated_at": iso_now(),
        "source": EVENTS_URL,
        "count": len(items),
        "items": items,
    }
    output_path = write_json("sangha_events.json", payload)
    return ScrapeResult("sangha_events.json", len(items), output_path)


if __name__ == "__main__":
    result = scrape()
    print(f"Wrote {result.item_count} events to {result.output_path}")
