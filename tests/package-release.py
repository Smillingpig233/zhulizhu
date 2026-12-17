#!/usr/bin/env python3
"""Build a validated static deployment ZIP for 助理猪 1.0.

Only files explicitly referenced by index.html plus files in vendor/ are packaged.
"""
from __future__ import annotations

import argparse
import html.parser
import os
from pathlib import Path
import sys
import zipfile

REQUIRED_VENDOR = {
    "vendor/lame-1.2.1.js",
    "vendor/pdf-3.11.174.min.js",
    "vendor/pdf-lib-1.17.1.min.js",
    "vendor/pdf.worker-3.11.174.min.js",
    "vendor/lame-LICENSE.txt",
    "vendor/pdf-lib-LICENSE.txt",
    "vendor/pdfjs-LICENSE.txt",
}


class _ReferenceParser(html.parser.HTMLParser):
    """Collect local asset references from HTML attributes."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.references: list[str] = []

    def handle_starttag(self, _tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for name, value in attrs:
            if name.lower() in {"src", "href", "poster", "data-src"} and value:
                self.references.append(value)


def _local_reference(value: str) -> str | None:
    """Return a safe local URL path, ignoring fragments, queries and external URLs."""
    value = value.strip()
    if not value or value.startswith(("#", "//")):
        return None
    if "://" in value or value.startswith(("data:", "mailto:", "javascript:")):
        return None
    value = value.split("#", 1)[0].split("?", 1)[0]
    if not value:
        return None
    return value


def collect_files(root: Path, entry: str = "index.html") -> list[tuple[Path, str]]:
    """Validate and return (source, archive name) pairs."""
    root = root.resolve()
    entry_path = (root / entry).resolve()
    if not entry_path.is_file() or root not in entry_path.parents:
        raise ValueError(f"entry HTML is missing or outside root: {entry}")

    parser = _ReferenceParser()
    parser.feed(entry_path.read_text(encoding="utf-8"))
    names = {entry.replace(os.sep, "/")}
    for raw in parser.references:
        local = _local_reference(raw)
        if local is None:
            continue
        candidate = (root / Path(local)).resolve()
        if root not in candidate.parents and candidate != root:
            raise ValueError(f"asset reference escapes root: {raw}")
        if not candidate.is_file():
            raise FileNotFoundError(f"HTML references missing asset: {raw}")
        names.add(candidate.relative_to(root).as_posix())

    vendor = root / "vendor"
    if not vendor.is_dir():
        raise FileNotFoundError("required vendor/ directory is missing")
    for name in REQUIRED_VENDOR:
        path = root / name
        if not path.is_file() or path.is_symlink():
            raise FileNotFoundError(f"required vendor resource is missing: {name}")
        names.add(name)

    result: list[tuple[Path, str]] = []
    for name in sorted(names):
        source = (root / Path(name)).resolve()
        if root not in source.parents or not source.is_file():
            raise FileNotFoundError(f"packaged resource is missing: {name}")
        result.append((source, name))
    return result


def build_zip(root: Path, output: Path, *, force: bool = False) -> list[str]:
    root = root.resolve()
    files = collect_files(root)
    output = output.resolve()
    if output == root or root in output.parents:
        raise ValueError("output ZIP must be outside the site root")
    if output.exists() and not force:
        raise FileExistsError(f"output already exists (use --force to replace): {output}")
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for source, name in files:
            archive.write(source, name)
    return [name for _, name in files]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1], help="site folder (default: parent of tests/)")
    parser.add_argument("--output", type=Path, help="ZIP path (default: dist folder beside the site)")
    parser.add_argument("--force", action="store_true", help="replace an existing output ZIP")
    args = parser.parse_args(argv)
    try:
        output = args.output or args.root.resolve().parent / "dist" / "assist-pig-1.0.zip"
        files = build_zip(args.root, output, force=args.force)
    except (OSError, ValueError, FileNotFoundError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    print(f"created {output.resolve()} ({len(files)} files)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
