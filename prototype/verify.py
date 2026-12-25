"""Run the server policy tests and the independent numerical check from the repository."""
from pathlib import Path
import subprocess
import shutil
subprocess.run([shutil.which("npm") or "npm","test"],cwd=Path(__file__).resolve().parent,check=True)
