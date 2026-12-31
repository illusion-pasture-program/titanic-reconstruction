"""Draws every texture of the fresh build, one script after another.

    python fresh/setup.py

They share one table of mean colours, so they must not run side by side.
"""
import subprocess
import sys
from pathlib import Path

here = Path(__file__).parent
# first_silk is called by first.py. suites_trace made suites-cloth.json, which is kept, from the prints.
NOT = {"first_silk.py", "suites_trace.py"}
for script in [here / "textures.py", *(p for p in sorted((here / "textures").glob("*.py")) if p.name not in NOT)]:
    print(script.name, flush=True)
    subprocess.run([sys.executable, str(script)], check=True, stdin=subprocess.DEVNULL)
