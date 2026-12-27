"""Construit l'archive Windows à partir des seuls fichiers publics suivis par Git."""

import json
import subprocess
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
version = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
name = f"SR1FOOT-Windows-v{version}"
output = root / "release" / f"{name}.zip"
roots = {"src", "image"}
files = {
    "ARCHITECTURE.md", "CHANGELOG.md", "INSTALLATION.md", "LICENSE",
    "README.md", "UTILISATION.md", "demarrer.bat", "fdm.bat",
    "installer.bat", "lancer-sr1-foot.vbs", "package.json", "package-lock.json",
}
forbidden = {"data", "img", "sauvegarde", "extensions", "node_modules", "runtime", ".runtime"}
tracked = subprocess.run(
    ["git", "ls-files", "-z", "--cached"], cwd=root, check=True, capture_output=True
).stdout.decode("utf-8").split("\0")
selected = sorted(
    path for path in tracked if path and (path in files or path.split("/", 1)[0] in roots)
)
if any(path.split("/", 1)[0] in forbidden for path in selected):
    sys.exit("Archive refusée : données locales ou extensions présentes.")
missing = files - set(selected)
if missing:
    sys.exit(f"Archive incomplète : {sorted(missing)}")
output.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for path in selected:
        archive.write(root / path, f"{name}/{path}")
print(f"{output} : {len(selected)} fichiers, {output.stat().st_size} octets")
