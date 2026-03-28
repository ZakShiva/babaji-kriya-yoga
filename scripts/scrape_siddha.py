from __future__ import annotations

import re
from scrape_common import ScrapeResult, fetch_html, iso_now, strip_html, write_json

SOURCE_URLS = [
    "https://www.babajiskriyayoga.net/english/siddha-research-center.htm",
    "https://www.babajiskriyayoga.net/english/about-kriya-yoga.htm",
    "https://www.babajiskriyayoga.net/english/flexpaper-ui/babaji-9781895383005-lib.php",
]

SIDDHA_NAMES = [
    "Nandi Devar",
    "Agastyar",
    "Tirumular",
    "Boganathar",
    "Konganar",
    "Karuvoorar",
    "Sattaimuni",
    "Sundaranandar",
    "Ramadevar",
    "Kudambai",
    "Patanjali",
    "Kamalamuni",
    "Machamuni",
    "Gorakhnath",
    "Pambatti Siddhar",
    "Idaikkadar",
    "Sivavakkiyar",
    "Korakkar",
]


def extract_snippet(text: str, name: str, radius: int = 360) -> str | None:
    match = re.search(re.escape(name), text, re.IGNORECASE)
    if not match:
        return None
    start = max(0, match.start() - radius)
    end = min(len(text), match.end() + radius)
    snippet = text[start:end]
    snippet = re.sub(r"\s+", " ", snippet)
    return snippet.strip()


def synthesize_bio(name: str, corpora: list[str]) -> tuple[str, str]:
    combined = " ".join(filter(None, (extract_snippet(text, name) for text in corpora)))
    if combined:
        bio = combined[:900].strip()
        teachings = combined[:500].strip()
        return bio, teachings
    fallback = f"{name} is one of the 18 Siddhas referenced within the Babaji's Kriya Yoga tradition."
    return fallback, fallback


def scrape() -> ScrapeResult:
    corpora = [strip_html(fetch_html(url)) for url in SOURCE_URLS]
    items = []

    for name in SIDDHA_NAMES:
        bio, teachings = synthesize_bio(name, corpora)
        items.append(
            {
                "name": name,
                "bio": bio,
                "teachings": teachings,
                "birth_date": None,
                "commemoration_date": None,
                "photo_url": None,
                "translations": {},
                "source_urls": SOURCE_URLS,
            }
        )

    payload = {
        "generated_at": iso_now(),
        "sources": SOURCE_URLS,
        "count": len(items),
        "items": items,
    }
    output_path = write_json("siddha_masters.json", payload)
    return ScrapeResult("siddha_masters.json", len(items), output_path)


if __name__ == "__main__":
    result = scrape()
    print(f"Wrote {result.item_count} siddha records to {result.output_path}")
