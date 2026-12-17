#!/usr/bin/env python3
"""Host the site's Wikimedia Commons photos yourself.

Your pages currently load every photo straight from Wikimedia Commons. That works,
but it is slower, depends on Wikimedia being reachable, and the photos are large
JPEGs. This script:

  1. finds every Commons photo URL used in the site's HTML and CSS,
  2. downloads each one (at the exact sizes the pages ask for),
  3. converts it to a small WebP file in assets/images/,
  4. rewrites the HTML and CSS so the pages use the local copies.

Photo credits do not change: the credit links still point to the Commons file pages.

How to run (from the repository root, on your own computer):

    pip install pillow
    python tools/localize_images.py            # do it
    python tools/localize_images.py --dry-run  # only show what would happen

Then commit the new assets/images/ folder together with the changed HTML/CSS files.
Running it again is safe: it only touches URLs that still point at Commons, and a
photo that fails to download is left exactly as it was.
"""
import argparse
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib
from io import BytesIO

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("This script needs Pillow. Install it with:  pip install pillow")

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(REPO, "assets", "images")
# Overridable so the script can be tested against a local server.
BASE = os.environ.get("COMMONS_BASE", "https://commons.wikimedia.org/wiki/Special:FilePath/")
USER_AGENT = "CosmicCurious-image-script/1.0 (https://github.com/JackNguyen0101/Cosmic-Curious; personal educational site)"
STANDARD_WIDTHS = {500, 960, 1280}  # Wikimedia only reliably serves its standard thumbnail steps

URL_RE = re.compile(
    r"https://commons\.wikimedia\.org/wiki/Special:FilePath/([^\"'()\s?]+)\?width=(\d+)"
)


def slugify(raw_name, width):
    name = urllib.parse.unquote(raw_name)
    stem = os.path.splitext(name)[0]
    slug = re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")[:60].rstrip("-")
    return f"{slug}-{width}.webp"


def site_files():
    for root, dirs, files in os.walk(REPO):
        dirs[:] = [d for d in dirs if d not in {".git", "tools", "node_modules"}]
        for name in files:
            if name.endswith((".html", ".css")):
                yield os.path.join(root, name)


def download(raw_name, width, retries=4):
    url = f"{BASE}{raw_name}?width={width}"
    delay = 2.0
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.read()
        except urllib.error.HTTPError as err:
            if err.code in (429, 500, 502, 503, 504) and attempt < retries:
                wait = float(err.headers.get("Retry-After", delay)) if err.headers else delay
                time.sleep(min(wait, 30))
                delay *= 2
                continue
            raise
        except urllib.error.URLError:
            if attempt < retries:
                time.sleep(delay)
                delay *= 2
                continue
            raise
    raise RuntimeError("unreachable")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true", help="show what would be downloaded, change nothing")
    parser.add_argument("--quality", type=int, default=78, help="WebP quality 1-100 (default 78)")
    args = parser.parse_args()

    files = list(site_files())
    wanted = {}  # (raw_name, width) -> local filename
    used_names = {}
    for path in files:
        with open(path, encoding="utf-8") as fh:
            for raw_name, width in URL_RE.findall(fh.read()):
                key = (raw_name, int(width))
                if key in wanted:
                    continue
                local = slugify(raw_name, width)
                if local in used_names and used_names[local] != key:
                    local = local.replace(".webp", f"-{zlib.crc32(repr(key).encode()) % 10000}.webp")
                used_names[local] = key
                wanted[key] = local

    if not wanted:
        print("Nothing to do: no Wikimedia Commons photo URLs found in the HTML or CSS.")
        return 0

    odd = sorted({w for _, w in wanted} - STANDARD_WIDTHS)
    if odd:
        print(f"Note: widths {odd} are not Wikimedia standard sizes and may be rejected (HTTP 429).")

    print(f"Found {len(wanted)} photo files to host locally.")
    if args.dry_run:
        for (raw, width), local in sorted(wanted.items(), key=lambda kv: kv[1]):
            print(f"  would download {urllib.parse.unquote(raw)} @ {width}px -> assets/images/{local}")
        return 0

    os.makedirs(OUT_DIR, exist_ok=True)
    done = {}
    total = 0
    for i, ((raw, width), local) in enumerate(sorted(wanted.items(), key=lambda kv: kv[1]), 1):
        dest = os.path.join(OUT_DIR, local)
        try:
            if not os.path.exists(dest):
                data = download(raw, width)
                img = Image.open(BytesIO(data))
                img = img.convert("RGB")
                img.save(dest, "WEBP", quality=args.quality, method=6)
                time.sleep(0.4)  # be polite to Wikimedia
            size = os.path.getsize(dest)
            total += size
            done[(raw, width)] = local
            print(f"  [{i}/{len(wanted)}] ok     {local}  ({size // 1024} KB)")
        except Exception as err:  # keep going; leave this URL untouched
            print(f"  [{i}/{len(wanted)}] FAILED {local}: {err}")

    changed = 0
    for path in files:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()

        def swap(match):
            key = (match.group(1), int(match.group(2)))
            local = done.get(key)
            if not local:
                return match.group(0)
            rel = os.path.relpath(os.path.join(OUT_DIR, local), os.path.dirname(path))
            return rel.replace(os.sep, "/")

        new_text = URL_RE.sub(swap, text)
        if new_text != text:
            with open(path, "w", encoding="utf-8", newline="\n") as fh:
                fh.write(new_text)
            changed += 1
            print(f"  updated {os.path.relpath(path, REPO)}")

    failed = len(wanted) - len(done)
    print(f"\nHosted {len(done)} of {len(wanted)} photos ({total // 1024} KB total); updated {changed} files.")
    if failed:
        print(f"{failed} photo(s) failed and still load from Commons. Run the script again later to retry.")
        return 1
    print("Done. Commit assets/images/ and the updated HTML/CSS files.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
