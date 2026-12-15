import csv
import json
from pathlib import Path

work = Path("work")
def load(name):
    return json.loads((work / f"{name}.json").read_text())

species = [line.split("\t") for line in (work / "species.tsv").read_text().splitlines()]
taxa = load("taxonomy")
taxa[8] = load("tit")
species[8][1] = "Parus cinereus"
species[28][2] = "头部灰黑，嘴短粗而浅，颈侧至上胸有白色领斑，背橄榄绿。"
codes = {
    entry["SCIENTIFIC_NAME"]: entry["SPECIES_CODE"]
    for entry in csv.DictReader((work / "ebird_taxonomy.csv").open())
}
options, extra = load("photo_options"), load("photo_extra")
preferred = {
    1: 6, 2: 2, 4: 2, 5: 3, 6: -4, 7: 2, 9: 2, 11: 1, 13: 3, 14: 4,
    15: 5, 16: -3, 19: 0, 21: 2, 22: 2, 23: -8, 25: 6, 27: 6, 29: 6,
    31: 6, 32: -4, 33: 4, 34: 3, 35: 5, 36: -5, 37: -6, 38: -4,
    39: -4, 40: 4,
}
profiles = []
for i, ((name, scientific, traits, habitat, tip), taxon) in enumerate(zip(species, taxa), 1):
    choice = preferred.get(i, 0)
    photo = (options[str(i)][choice-1] if choice > 0 else
             extra[str(i)][-choice-1] if choice < 0 else taxon["photo"])
    assert photo and photo["license"] in {"CC-BY", "CC-BY-SA", "CC0"}
    profiles.append(dict(name=name, scientific=scientific, traits=traits, habitat=habitat,
                         tip=tip, ebird=f"https://ebird.org/species/{codes[scientific]}",
                         photo=photo))

new_tit = {record["area"]:record for record in load("tit_counts")}
occurrences = [new_tit[row["area"]] if row["name"] == "大山雀" else row for row in load("occurrences")]
assert all("months" in row or row["area"] == "苏鲁交界" for row in occurrences)
assert all(row["total"]>=sum(row["months"]) for row in occurrences if "months" in row)
(work / "final_data.json").write_text(json.dumps({"profiles": profiles, "occurrences": occurrences}, ensure_ascii=False))
