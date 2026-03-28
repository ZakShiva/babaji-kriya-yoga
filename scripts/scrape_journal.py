from __future__ import annotations

import re
from scrape_common import ScrapeResult, fetch_html, iso_now, strip_html, text_lines, write_json

ARCHIVE_URL = "https://www.babajiskriyayoga.net/english/articles.htm"
ISSUE_PATTERN = re.compile(
    r"^Kriya Yoga Journal - Volume (?P<volume>\d+) Number (?P<number>\d+) - (?P<season>.+?) (?P<year>\d{4})$",
    re.IGNORECASE,
)


def split_title_and_author(raw: str) -> tuple[str, str | None]:
    if ", by " in raw:
        title, author = raw.rsplit(", by ", 1)
        return title.strip(), author.strip()
    if " by " in raw:
        title, author = raw.rsplit(" by ", 1)
        return title.strip(), author.strip()
    return raw.strip(), None


def scrape() -> ScrapeResult:
    html = fetch_html(ARCHIVE_URL)
    lines = text_lines(strip_html(html))

    current_issue: dict | None = None
    items: list[dict] = []

    for line in lines:
        issue_match = ISSUE_PATTERN.match(line)
        if issue_match:
            current_issue = {
                "volume": int(issue_match.group("volume")),
                "number": int(issue_match.group("number")),
                "season": issue_match.group("season").strip(),
                "year": int(issue_match.group("year")),
            }
            continue

        if not current_issue:
            continue

        if line.lower().startswith("kriya yoga articles"):
            continue

        if len(line) < 6:
            continue

        title, author = split_title_and_author(line)
        items.append(
            {
                "title": title,
                "author": author,
                "category": "journal",
                "language": "en",
                "min_initiation_level": 0,
                "is_teacher_only": False,
                "source_url": ARCHIVE_URL,
                "issue_title": (
                    f"Kriya Yoga Journal - Volume {current_issue['volume']} "
                    f"Number {current_issue['number']} - {current_issue['season']} {current_issue['year']}"
                ),
                "issue_volume": current_issue["volume"],
                "issue_number": current_issue["number"],
                "issue_season": current_issue["season"],
                "issue_year": current_issue["year"],
                "content": title,
            }
        )

    payload = {
        "generated_at": iso_now(),
        "source": ARCHIVE_URL,
        "count": len(items),
        "items": items,
    }
    output_path = write_json("journal_articles.json", payload)
    return ScrapeResult("journal_articles.json", len(items), output_path)


if __name__ == "__main__":
    result = scrape()
    print(f"Wrote {result.item_count} journal entries to {result.output_path}")
