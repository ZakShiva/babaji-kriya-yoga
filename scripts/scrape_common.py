from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from typing import Iterable
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
CACHE_DIR = DATA_DIR / "_http_cache"
USER_AGENT = "BabajiKriyaYogaScraper/1.0 (+https://github.com/ZakShiva/babaji-kriya-yoga)"


def ensure_output_dirs() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)


def iso_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def cache_path_for(url: str) -> Path:
    parsed = urlparse(url)
    filename = slugify(f"{parsed.netloc}-{parsed.path or 'root'}") or "page"
    return CACHE_DIR / f"{filename}.html"


def fetch_html(url: str, *, refresh: bool = True, timeout: int = 30) -> str:
    ensure_output_dirs()
    cache_path = cache_path_for(url)
    if cache_path.exists() and not refresh:
        return cache_path.read_text(encoding="utf-8")

    request = Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    with urlopen(request, timeout=timeout) as response:
        html = response.read().decode("utf-8", errors="replace")
    cache_path.write_text(html, encoding="utf-8")
    return html


class _LinkParser(HTMLParser):
    def __init__(self, base_url: str):
        super().__init__()
        self.base_url = base_url
        self.links: list[dict[str, str]] = []
        self._href: str | None = None
        self._parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag != "a":
            return
        attr_map = dict(attrs)
        href = attr_map.get("href")
        if not href:
            return
        self._href = urljoin(self.base_url, href)
        self._parts = []

    def handle_data(self, data: str) -> None:
        if self._href:
            self._parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag != "a" or not self._href:
            return
        text = clean_text(" ".join(self._parts))
        self.links.append({"url": self._href, "text": text})
        self._href = None
        self._parts = []


def extract_links(html: str, base_url: str) -> list[dict[str, str]]:
    parser = _LinkParser(base_url)
    parser.feed(html)
    seen: set[str] = set()
    unique_links: list[dict[str, str]] = []
    for link in parser.links:
        if link["url"] in seen:
            continue
        seen.add(link["url"])
        unique_links.append(link)
    return unique_links


def strip_html(html: str) -> str:
    without_noise = re.sub(r"(?is)<(script|style|noscript).*?>.*?</\1>", " ", html)
    with_breaks = re.sub(r"(?i)</(p|div|li|h1|h2|h3|h4|h5|tr|br|section|article)>", "\n", without_noise)
    text = re.sub(r"(?s)<[^>]+>", " ", with_breaks)
    return clean_text(unescape(text))


def clean_text(value: str) -> str:
    value = value.replace("\xa0", " ")
    value = re.sub(r"[ \t\r\f\v]+", " ", value)
    value = re.sub(r"\n\s*\n\s*\n+", "\n\n", value)
    return value.strip()


def text_lines(value: str) -> list[str]:
    return [line.strip(" -*\t") for line in value.splitlines() if line.strip(" -*\t")]


def write_json(filename: str, payload: dict) -> Path:
    ensure_output_dirs()
    output_path = DATA_DIR / filename
    output_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return output_path


def first_match(patterns: Iterable[str], text: str) -> str | None:
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return clean_text(match.group(1))
    return None


@dataclass
class ScrapeResult:
    filename: str
    item_count: int
    output_path: Path
