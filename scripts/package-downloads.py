"""Prepare this static site's downloadable ZIPs after running npm run build."""
import argparse
import hashlib
import json
import lzma
import os
from pathlib import Path
import shutil
import tarfile
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DOWNLOAD = ROOT / "dist" / "download"
PROJECT = "Observatory-GPU-Project.zip"
OFFLINE = "Observatory-GPU-Offline.zip"
COMPACT = "Observatory-GPU-Full.zip"
DIRECTORY = "Observatory-ZIP-Directory.bin"
LIMIT = 25 * 1024 * 1024


def project_files():
    # Keep the normal checkout layout. Downloads are derived from this tree
    # and must not recursively embed earlier release ZIPs.
    names = [".nojekyll", "GEOMETRY.md", "LICENSE", "README.md", "index.html", "package.json"]
    for folder in ["dist", "scripts", "tests"]:
        for base, dirs, files in os.walk(ROOT / folder):
            dirs[:] = [d for d in dirs if d not in ("__pycache__", "node_modules") and Path(base, d) != DOWNLOAD]
            for name in files:
                if name != ".DS_Store" and not name.endswith(".pyc"):
                    names.append(Path(base, name).relative_to(ROOT).as_posix())
    return sorted(names)


def write_zip(target, names, mode="w"):
    with zipfile.ZipFile(target, mode, compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in names:
            archive.write(ROOT / name, name)


def verify(path):
    with zipfile.ZipFile(path) as archive:
        corrupt = archive.testzip()
        if corrupt:
            raise ValueError(f"CRC mismatch in {corrupt}")
        return archive.start_dir


def digest(path):
    with path.open("rb") as file:
        h = hashlib.sha256()
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            h.update(chunk)
        return h.hexdigest()


def part(path, take):
    sha = digest(path)
    return {"url": f"{path.name}?v={sha[:16]}", "size": path.stat().st_size, "take": take, "sha256": sha}


def package(output):
    # Build outside dist until the size, ZIP structure and browser assembly
    # checks succeed. The caller can archive the resulting dist unchanged.
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        stage = Path(temp)
        files = project_files()
        project, offline, full = stage / PROJECT, stage / OFFLINE, stage / "release.zip"
        write_zip(project, files)
        write_zip(offline, ["offline.html"])
        shutil.copyfile(project, full)
        write_zip(full, ["offline.html"], mode="a")
        web_records, offline_records, start = verify(project), verify(offline), verify(full)
        footer = stage / DIRECTORY
        with full.open("rb") as file:
            file.seek(start)
            footer.write_bytes(file.read())
        descriptors = [part(project, web_records), part(offline, offline_records), part(footer, footer.stat().st_size)]
        assembled = hashlib.sha256()
        for name, item in zip([project, offline, footer], descriptors):
            with name.open("rb") as file:
                assembled.update(file.read(item["take"]))
        release = digest(full)
        if assembled.hexdigest() != release:
            raise ValueError("The downloadable parts did not reproduce the standard full ZIP")

        # Retain the old direct compact-download URL for existing bookmarks.
        tarball = stage / "Event-Horizon-Observatory.tar.xz"
        filters = [{"id": lzma.FILTER_LZMA2, "preset": 4, "dict_size": 64 * 1024 * 1024}]
        with lzma.open(tarball, "wb", filters=filters) as stream, tarfile.open(fileobj=stream, mode="w|", format=tarfile.GNU_FORMAT) as tar:
            for name in files + ["offline.html"]:
                tar.add(ROOT / name, arcname=name, recursive=False)
        with zipfile.ZipFile(stage / COMPACT, "w") as archive:
            archive.write(tarball, tarball.name)
        verify(stage / COMPACT)
        for name in (PROJECT, OFFLINE, COMPACT, DIRECTORY):
            if (stage / name).stat().st_size > LIMIT:
                raise ValueError(f"{name} exceeds the static host's file limit")

        settings = {"name": "Event-Horizon-Observatory.zip", "files": descriptors}
        page = (ROOT / "scripts/download-page.html").read_text(encoding="utf-8")
        values = {"SIZE": f"{full.stat().st_size / 1024**2:.1f}", "RELEASE": release[:16],
                  "PROJECT_URL": descriptors[0]["url"], "OFFLINE_URL": descriptors[1]["url"],
                  "ARCHIVE": json.dumps(settings, separators=(",", ":")),
                  "SCRIPT": (ROOT / "scripts/download-page.js").read_text(encoding="utf-8")}
        for key, value in values.items():
            page = page.replace(f"@@{key}@@", value)
        (stage / "index.html").write_text(page, encoding="utf-8")
        DOWNLOAD.mkdir(exist_ok=True)
        for name in (PROJECT, OFFLINE, COMPACT, DIRECTORY, "index.html"):
            shutil.copyfile(stage / name, DOWNLOAD / name)
        shutil.copyfile(full, output)
        print(f"{output} ({output.stat().st_size:,} bytes, {len(files)+1} files)\nSHA-256 {release}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="destination for the one-extraction ZIP, outside the checkout")
    args = parser.parse_args()
    output = args.archive.resolve()
    if output.is_relative_to(ROOT):
        parser.error("Place the full archive outside the checkout so it cannot be included in itself")
    output.parent.mkdir(parents=True, exist_ok=True)
    package(output)
