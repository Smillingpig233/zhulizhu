#!/usr/bin/env python3
"""Build the same 助理猪 2.0 website as Cloudflare Pages and optionally export a ZIP."""
import argparse
from pathlib import Path
import subprocess
import sys
import zipfile


def build_zip(root: Path, output: Path, *, force: bool = False) -> list[str]:
    root, output = root.resolve(), output.resolve()
    site = root / "dist"
    if output == site or site in output.parents:
        raise ValueError("choose a ZIP outside the dist folder")
    if output.exists() and not force:
        raise FileExistsError(f"output exists: {output} (use --force to replace it)")
    subprocess.run(["node", "scripts/build.mjs"], cwd=root, check=True)
    files = sorted(p for p in site.rglob("*") if p.is_file())
    names = [p.relative_to(site).as_posix() for p in files]
    if not {"index.html", "_headers", "mark.svg", "app.js", "app.css"} <= set(names):
        raise ValueError("missing built assets")
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w" if force else "x", compression=zipfile.ZIP_DEFLATED) as archive:
        for source, name in zip(files, names):
            archive.write(source, name)
    return names


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    output = args.output or args.root / "zhulizhu-2.0-pages.zip"
    try:
        names = build_zip(args.root, output, force=args.force)
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    print(f"created {output.resolve()} ({len(names)} files)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
