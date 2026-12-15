"""Create a resumable GBIF download plan from the workbook, then run curl."""
import json
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlencode

from openpyxl import load_workbook

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "outputs"))
from gbif_download import BASE, params_for

folder = root / "work" / "forest_raw"
folder.mkdir(exist_ok=True)
taxa = json.loads((root / "gbif_raw/taxa.json").read_text())
sheet = load_workbook(root / "outputs/小鸟_GBIF完整数据.xlsx", read_only=True, data_only=True)
pairs = list(sheet["地区汇总"].values)[1:]
plan = {}
for i, (bird, scientific, region, *_) in enumerate(pairs):
    if region == "苏鲁交界":
        continue
    assert taxa[bird]["scientificName"] == scientific
    for year in range(2015, 2026):
        cached = root / "gbif_raw" / f"{bird}__{region}__{year}" / "task.json"
        if cached.exists() and json.loads(cached.read_text())["status"] == "SUCCEEDED":
            continue
        query = params_for(taxa[bird]["taxonKey"], region, year)
        url = BASE + "/occurrence/search?" + urlencode({**query, "limit": 12})
        plan[f"{i:03}-{year}.json"] = dict(bird=bird, region=region, year=year, url=url)

(folder / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=2))
lines = []
for name in sorted(plan, key=lambda name: name[4:]):
    path = folder / name
    if path.exists():
        try:
            if "results" in json.loads(path.read_bytes()):
                continue
        except ValueError:
            pass
    lines.extend([f'url = "{plan[name]["url"]}"', f'output = "{path}"'])
print("Pending", len(lines)//2)
config = folder / "requests.txt"
config.write_text("\n".join(lines) + "\n")
if "--run" in sys.argv and lines:
    subprocess.run(["curl", "--parallel", "--parallel-max", "5", "-fsS", "--compressed",
                    "--retry", "2", "--max-time", "30", "-K", str(config)], check=True)
