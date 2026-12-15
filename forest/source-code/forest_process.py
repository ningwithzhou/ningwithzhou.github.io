"""Offline build. Read only locally saved GBIF pages and workbook rows."""
import base64
import csv
import gzip
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

from openpyxl import load_workbook

work = Path(__file__).resolve().parent
root = work.parent
site = root / "outputs/forest"
raw = root / "gbif_raw"
samples = work / "forest_raw"

def read(path):
    return json.loads(path.read_bytes())

def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))

workbook = load_workbook(root / "outputs/小鸟_GBIF完整数据.xlsx", read_only=True, data_only=True)
taxa = read(raw/"taxa.json")
media = {item["name"]: item for item in read(work/"final_data.json")["profiles"]}
birds = {}
for i, (name, latin, traits, habitat, tip, region_list) in enumerate(list(workbook["40种鸟资料"].values)[1:], 1):
    assert latin == taxa[name]["scientificName"] == media[name]["scientific"]
    regions = region_list.split("、")
    birds[name] = dict(id=i,name=name,latin=latin,traits=traits,habitat=habitat,tip=tip,
                       regions=regions,photo=media[name]["photo"],years={area:{} for area in regions})

assert len(birds)==40 and sum(len(b["regions"]) for b in birds.values())==302
records = defaultdict(list)
source_list = []
source_ids = {}
seen = set()
problems = Counter()
stats = Counter()
checksums = []
def consume(task, results, total):
    name, region, year = task["bird"],task["region"],task["year"]
    bird = birds[name]
    assert str(year) not in bird["years"][region]
    count = 0
    for row in results:
        if row.get("speciesKey") != taxa[name]["taxonKey"] or row.get("species") != bird["latin"]:
            problems["taxonomy"]+=1
            continue
        if row.get("basisOfRecord")!="HUMAN_OBSERVATION" or row.get("occurrenceStatus") not in ("PRESENT","DETECTED"):
            problems["status"]+=1
            continue
        date = row.get("eventDate","").split("T")[0]
        if date[:4]!=str(year) or "RECORDED_DATE_INVALID" in row.get("issues",[]):
            problems["date"]+=1
            continue
        lat,lon = row.get("decimalLatitude"),row.get("decimalLongitude")
        if not (lat is not None and lon is not None and 0 < lat < 60 and 70 < lon < 140):
            problems["coordinates"]+=1
            continue
        key = str(row["gbifID"])
        if key in seen:
            problems["duplicate"]+=1
            continue
        seen.add(key)
        dataset = (row.get("datasetName",""),row["datasetKey"],row.get("license",""))
        if dataset not in source_ids:
            source_ids[dataset] = len(source_list)
            source_list.append(dataset)
        area = row.get("gadm",{}).get("level2",{}).get("name","")
        clock = row.get("eventTime","")
        records[name,region].append([date,clock,lat,lon,row.get("locality",""),area,key,
                                     row.get("occurrenceID",""),row.get("coordinateUncertaintyInMeters"),
                                     source_ids[dataset]])
        stats["withTime"]+=int(bool(clock))
        count+=1
    bird["years"][region][str(year)] = [count,total]
    stats["queries"]+=1
    stats["rows"]+=count
    stats["partial"]+=int(count<total)

# The previously exported CSV identifies the exact set of older records to show.
with (root/"outputs/GBIF逐条观测地点/麻雀.csv").open(encoding="utf-8-sig") as f:
    csv_ids = {r["gbifID"] for r in csv.DictReader(f)}
with (root/"outputs/GBIF原始文件校验.csv").open(encoding="utf-8-sig") as f:
    files = {r["原始文件"]: r["SHA-256"] for r in csv.DictReader(f)}
for task in read(raw/"manifest.json")["completed"]:
    assert task["status"]=="SUCCEEDED"
    folder = raw / "{bird}__{region}__{year}".format(**task)
    rows = []
    for path in sorted(folder.glob("month*.json")):
        contents = path.read_bytes()
        checksum = hashlib.sha256(contents).hexdigest()
        assert files[str(path.relative_to(root))]==checksum
        rows.extend(json.loads(contents)["_gbif_response"]["results"])
    assert len(rows)==task["downloadedRecords"]
    for row in rows:
        csv_ids.remove(str(row["gbifID"]))
    consume(task,rows,task["requestedCount"])
assert not csv_ids
print("From CSV",stats,problems,flush=True)
for file, task in read(samples/"plan.json").items():
    try:
        contents = (samples/file).read_bytes()
        page = json.loads(contents)
    except (FileNotFoundError, ValueError):
        problems["unavailable"]+=1
        continue
    assert page["offset"]==0 and len(page["results"])==min(12,page["count"])
    checksums.append([file,hashlib.sha256(contents).hexdigest(),task["url"]])
    consume(task, page["results"],page["count"])
with (work/"forest_checksums.csv").open("w") as f:
    csv.writer(f).writerows([["file","sha256","url"],*checksums])

for name,bird in birds.items():
    bird["count"] = 0
    for i,region in enumerate(bird["regions"]):
        rows = records[name,region]
        rows.sort(key=lambda r:(r[0],r[1],r[6]),reverse=True)
        assert len(rows)==sum(v[0] for v in bird["years"][region].values())
        bird["count"]+=len(rows)
        if rows:
            key = f'{bird["id"]}-{i}'
            compressed=base64.b64encode(gzip.compress(encode(rows).encode(),mtime=0)).decode()
            (site/f"obs-{key}.js").write_text(f"observations('{key}','{compressed}')\n")
    assert bird["count"]>0, name
assert stats["rows"]==len(seen)
(site/"catalog.js").write_text("const atlas = "+encode(dict(birds=list(birds.values()),sources=source_list,stats=stats))+";\n")
print(stats,problems,len(source_list),len(checksums))
print("Birds",[(b["name"],b["count"]) for b in birds.values()])
