from __future__ import annotations

import subprocess
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
PYTHON_DIR = PROJECT_ROOT / "python"


def build_engine() -> int:
    """Build engine.exe from main.py using PyInstaller.

    This script should be executed from the project root with the virtual
    environment already activated, e.g.:

        cd /d e:\\MagicPDF
        python -m python.build_engine
    """

    main_py = PYTHON_DIR / "main.py"
    if not main_py.exists():
        print(f"[build_engine] main.py not found at: {main_py}")
        return 1

    # 使用当前 Python 解释器通过 -m 调用 PyInstaller，避免依赖 pyinstaller.exe 在 PATH 中
    cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--onefile",
        "--noconsole",
        "--name",
        "engine",
        str(main_py),
    ]

    print("[build_engine] Running:", " ".join(cmd))
    result = subprocess.run(cmd, cwd=PYTHON_DIR)

    if result.returncode != 0:
        print(f"[build_engine] PyInstaller failed with code {result.returncode}")
        return result.returncode

    print("[build_engine] Build completed. engine.exe should be in python/dist/")
    return 0


if __name__ == "__main__":
    raise SystemExit(build_engine())
