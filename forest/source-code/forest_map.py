import json
from pathlib import Path
src=Path(__file__).resolve().parent
regions=json.loads((src/"gadm.json").read_text())["features"]
collection={"type":"FeatureCollection","features":[]}
for feature in regions:
    if feature["properties"]["GID_1"].startswith("CHN.") and feature["properties"]["GID_1"].endswith("_1"):
        p=feature["properties"]
        collection["features"].append({"type":"Feature","id":p["GID_1"],"properties":{"zh":p["NL_NAME_1"].split("|")[0]},"geometry":feature["geometry"]})
(src.parent/"outputs/forest/provinces.js").write_text("window.regions="+json.dumps(collection,ensure_ascii=False,separators=(",",":"))+";\n")
