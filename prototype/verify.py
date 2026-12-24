"""Rebuild in a scratch directory and compare every generated output with this checkout."""
from __future__ import annotations

import filecmp
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PY = sys.executable


def run(directory, *args):
    subprocess.run(args, cwd=directory, check=True,
                   env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"})


def same(source, output):
    if not filecmp.cmp(source, output, shallow=False):
        raise SystemExit(f"Reproduction mismatch in {source.name}")
    print(f"Matched {source.name}", flush=True)


def main():
    node = shutil.which("node")
    if not node:
        raise SystemExit("Install Node.js 18 or newer to run the browser arithmetic checks.")
    with tempfile.TemporaryDirectory(prefix="groww-paths-") as scratch:
        base = Path(scratch)
        work = base / "prototype"
        shutil.copytree(ROOT, work, ignore=shutil.ignore_patterns("__pycache__", ".venv", ".env*"))
        run(work / "engine", PY, "-m", "unittest", "discover")
        run(work, PY, "-m", "unittest", "test_bridge", "test_listing")
        run(work / "engine", PY, "run_export.py")
        same(ROOT / "engine/scenarios.json", work / "engine/scenarios.json")
        run(work, PY, "screen_examples.py")
        same(ROOT / "fictional-examples.json", work / "fictional-examples.json")
        same(ROOT / "engine/fictional-examples.json", work / "fictional-examples.json")
        run(work, PY, "scripts/prepare.py")
        same(ROOT / "dist/scenarios.js", work / "dist/scenarios.js")
        run(work, node, "scripts/test-client.cjs")
        run(work, PY, "scripts/export.py", str(base / "index.html"))
        same(ROOT.parent / "index.html", base / "index.html")
    print("All checks passed. The browser journey tests run separately.")


if __name__ == "__main__":
    main()
