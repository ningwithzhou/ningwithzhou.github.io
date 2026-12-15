#!/usr/bin/env python3
"""Save paged GBIF occurrence search responses locally as raw JSON."""

from __future__ import annotations

import csv
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

BASE = "https://api.gbif.org/v1"
YEARS = range(2015, 2026)
PAGE_SIZE = 300
MAX_OFFSET = 100000
WORK = Path(__file__).resolve().parents[1]
RAW_DIR = WORK / "gbif_raw"
RAW_DIR.mkdir(exist_ok=True)
REGIONS = {
    "安徽": "CHN.1_1", "北京": "CHN.2_1", "重庆": "CHN.3_1", "福建": "CHN.4_1",
    "甘肃": "CHN.5_1", "广东": "CHN.6_1", "广西": "CHN.7_1", "贵州": "CHN.8_1",
    "海南": "CHN.9_1", "河北": "CHN.10_1", "黑龙江": "CHN.11_1", "河南": "CHN.12_1",
    "湖北": "CHN.13_1", "湖南": "CHN.14_1", "江苏": "CHN.15_1", "江西": "CHN.16_1",
    "吉林": "CHN.17_1", "辽宁": "CHN.18_1", "内蒙古": "CHN.19_1", "宁夏": "CHN.20_1",
    "青海": "CHN.21_1", "陕西": "CHN.22_1", "山东": "CHN.23_1", "上海": "CHN.24_1",
    "山西": "CHN.25_1", "四川": "CHN.26_1", "天津": "CHN.27_1", "新疆": "CHN.28_1",
    "西藏": "CHN.29_1", "云南": "CHN.30_1", "浙江": "CHN.31_1",
}


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def request_json(params: dict, endpoint: str = "occurrence/search") -> tuple[dict, str]:
    url = f"{BASE}/{endpoint}?{urllib.parse.urlencode(params)}"
    for attempt in range(7):
        try:
            completed = subprocess.run([
                "curl", "-fsSL", "--retry", "2", "--retry-all-errors", "--retry-delay", "1",
                "--max-time", "120", "-H", "Accept: application/json", "-A", "BirdWorkbookResearch/2.0", url,
            ], check=True, capture_output=True, timeout=150)
            return json.loads(completed.stdout), url
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired, json.JSONDecodeError) as exc:
            if attempt == 6:
                raise RuntimeError(f"GBIF 请求失败: {url}\n{exc}") from exc
            time.sleep(min(60, 2 ** attempt))
    raise AssertionError("unreachable")


def read_scope() -> tuple[dict[str, str], list[dict[str, str]]]:
    profiles = json.loads((WORK / "work" / "final_data.json").read_text(encoding="utf-8"))["profiles"]
    birds = {row["name"].strip(): row["scientific"].strip() for row in profiles}
    pairs = json.loads((WORK / "work" / "occurrences.json").read_text(encoding="utf-8"))
    return birds, [{"bird": row["name"], "region": row["area"]} for row in pairs]


def params_for(taxon_key: int, region: str, year: int, month: int | None = None) -> dict:
    params = {
        "taxonKey": taxon_key,
        "country": "CN" if region not in {"澳门", "台湾", "香港"} else {"澳门": "MO", "台湾": "TW", "香港": "HK"}[region],
        "year": year,
        "basisOfRecord": "HUMAN_OBSERVATION",
        "occurrenceStatus": "PRESENT",
        "hasCoordinate": "true",
    }
    if region in REGIONS:
        params["gadmGid"] = REGIONS[region]
    else:
        params["country"] = {"澳门": "MO", "台湾": "TW", "香港": "HK"}[region]
    if month is not None:
        params["month"] = month
    return params


def save_response(path: Path, response: dict, url: str, query: dict, count: int) -> None:
    data = {"_gbif_query": {**query, "url": url, "requestedCount": count, "downloadedAt": now()}, "_gbif_response": response}
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def download_task(item: dict, taxon_keys: dict[str, int]) -> dict:
    bird, region, year = item["bird"], item["region"], item["year"]
    task_dir = RAW_DIR / f"{bird}__{region}__{year}"
    task_dir.mkdir(exist_ok=True)
    task_path = task_dir / "task.json"
    if task_path.exists():
        previous = json.loads(task_path.read_text(encoding="utf-8"))
        if previous.get("status") == "SUCCEEDED":
            return previous
    base = params_for(taxon_keys[bird], region, year)
    count_response, count_url = request_json({**base, "limit": 0})
    requested_count = int(count_response.get("count", 0))
    months = range(1, 13) if requested_count > MAX_OFFSET - PAGE_SIZE else [None]
    task = {"bird": bird, "region": region, "year": year, "taxonKey": taxon_keys[bird],
            "countUrl": count_url, "requestedCount": requested_count, "startedAt": now(), "status": "RUNNING"}
    task_path.write_text(json.dumps(task, ensure_ascii=False, indent=2), encoding="utf-8")
    total = 0
    scopes = []
    for month in months:
        scoped = params_for(taxon_keys[bird], region, year, month)
        month_response, month_url = request_json({**scoped, "limit": 0})
        scoped_count = int(month_response.get("count", 0))
        pages = 0
        for offset in range(0, scoped_count, PAGE_SIZE):
            path = task_dir / f"month-{month or 0:02d}__offset-{offset:06d}.json"
            if path.exists():
                cached = json.loads(path.read_text(encoding="utf-8"))
                total += len(cached.get("_gbif_response", {}).get("results", []))
                pages += 1
                continue
            response, url = request_json({**scoped, "limit": PAGE_SIZE, "offset": offset})
            save_response(path, response, url, {"bird": bird, "region": region, "year": year,
                         "month": month, "offset": offset, "limit": PAGE_SIZE, "taxonKey": taxon_keys[bird]}, scoped_count)
            total += len(response.get("results", []))
            pages += 1
        scopes.append({"month": month, "countUrl": month_url, "requestedCount": scoped_count, "pages": pages})
        task["scopes"] = scopes
        task_path.write_text(json.dumps(task, ensure_ascii=False, indent=2), encoding="utf-8")
    task.update({"scopes": scopes, "downloadedRecords": total, "status": "SUCCEEDED", "finishedAt": now()})
    task_path.write_text(json.dumps(task, ensure_ascii=False, indent=2), encoding="utf-8")
    return task


def main() -> None:
    birds, pairs = read_scope()
    taxon_keys = {}
    taxa_path = RAW_DIR / "taxa.json"
    if taxa_path.exists():
        cached_taxa = json.loads(taxa_path.read_text(encoding="utf-8"))
        taxon_keys = {bird: int(info["taxonKey"]) for bird, info in cached_taxa.items() if bird in birds}
    for bird, scientific in birds.items():
        if bird in taxon_keys:
            continue
        match, _ = request_json({"name": scientific, "kingdom": "Animalia", "class": "Aves"}, "species/match")
        key = match.get("acceptedUsageKey") or match.get("usageKey")
        if match.get("matchType") != "EXACT" or match.get("rank") != "SPECIES" or not key:
            raise RuntimeError(f"GBIF 未精确匹配鸟种 {bird} {scientific}: {match}")
        taxon_keys[bird] = int(key)
    (RAW_DIR / "taxa.json").write_text(json.dumps({bird: {"scientificName": name, "taxonKey": taxon_keys[bird]}
        for bird, name in birds.items()}, ensure_ascii=False, indent=2), encoding="utf-8")
    (RAW_DIR / "scope.json").write_text(json.dumps({"years": [2015, 2025], "filters": {
        "basisOfRecord": "HUMAN_OBSERVATION", "occurrenceStatus": "PRESENT", "hasCoordinate": True},
        "pairs": pairs, "createdAt": now()}, ensure_ascii=False, indent=2), encoding="utf-8")
    tasks, skipped = [], []
    for pair in pairs:
        if pair["region"] == "苏鲁交界":
            skipped.append(pair | {"reason": "没有定义统一 GBIF 行政边界"})
            continue
        if pair["region"] not in REGIONS and pair["region"] not in {"澳门", "台湾", "香港"}:
            skipped.append(pair | {"reason": "未配置 GBIF 行政边界"})
            continue
        for year in YEARS:
            task_path = RAW_DIR / f"{pair['bird']}__{pair['region']}__{year}" / "task.json"
            if task_path.exists():
                try:
                    if json.loads(task_path.read_text(encoding="utf-8")).get("status") == "SUCCEEDED":
                        continue
                except json.JSONDecodeError:
                    pass
            tasks.append(pair | {"year": year})
    if not tasks:
        manifest = {"createdAt": now(), "completed": [], "failed": [], "skipped": skipped, "allTaskDirectoriesComplete": True}
        (RAW_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print("所有任务目录都已完成。")
        return
    completed, failed = [], []
    with ThreadPoolExecutor(max_workers=int(os.environ.get("GBIF_WORKERS", "4"))) as pool:
        futures = {pool.submit(download_task, item, taxon_keys): item for item in tasks}
        for number, future in enumerate(as_completed(futures), 1):
            item = futures[future]
            try:
                result = future.result()
                completed.append(result)
                print(f"[{number}/{len(futures)}] {item['bird']} {item['region']} {item['year']}: {result['downloadedRecords']}", flush=True)
            except Exception as exc:
                failed.append(item | {"error": repr(exc)})
                print(f"FAILED {item}: {exc}", file=sys.stderr, flush=True)
    manifest = {"createdAt": now(), "completed": completed, "failed": failed, "skipped": skipped}
    (RAW_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    if failed:
        raise SystemExit(f"{len(failed)} 个查询失败。详见 {RAW_DIR / 'manifest.json'}")
    print(f"原始查询结果已保存到 {RAW_DIR}")


if __name__ == "__main__":
    main()
