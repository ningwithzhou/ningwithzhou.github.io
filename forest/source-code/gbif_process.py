#!/usr/bin/env python3
"""Read only local GBIF JSON pages and build CSVs plus an Excel workbook."""

from __future__ import annotations

import csv
import hashlib
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import xlsxwriter

WORK = Path(__file__).resolve().parents[1]
RAW_DIR = WORK / "gbif_raw"
OUT_DIR = WORK / "outputs"
DETAIL_DIR = OUT_DIR / "GBIF逐条观测地点"
OUTPUT_XLSX = OUT_DIR / "小鸟_GBIF完整数据.xlsx"
FIELDS = ["鸟种", "学名", "地区", "年份", "月份", "日期", "纬度", "经度", "具体地点", "坐标误差米", "occurrenceID", "gbifID", "datasetName", "license", "basisOfRecord", "occurrenceStatus", "stateProvince", "taxonKey", "datasetKey", "原始文件"]


def value(row: dict, *keys: str) -> str:
    for key in keys:
        item = row.get(key)
        if item is not None and str(item).strip():
            return str(item).strip()
    return ""


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def main() -> None:
    manifest_path = RAW_DIR / "manifest.json"
    taxa_path = RAW_DIR / "taxa.json"
    scope_path = RAW_DIR / "scope.json"
    if not all(path.exists() for path in (manifest_path, taxa_path, scope_path)):
        raise SystemExit("找不到下载清单。请先运行 gbif_download.py")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    completed = list(manifest.get("completed", []))
    known = {(item.get("bird"), item.get("region"), item.get("year")) for item in completed}
    for task_path in RAW_DIR.glob("*/task.json"):
        try:
            item = json.loads(task_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        key = (item.get("bird"), item.get("region"), item.get("year"))
        if item.get("status") == "SUCCEEDED" and key not in known:
            completed.append(item)
            known.add(key)
    manifest["completed"] = completed
    taxa = json.loads(taxa_path.read_text(encoding="utf-8"))
    pairs = json.loads(scope_path.read_text(encoding="utf-8"))["pairs"]
    profiles = json.loads((WORK / "work" / "final_data.json").read_text(encoding="utf-8"))["profiles"]
    expected = {(row["bird"], row["region"]) for row in pairs}
    scientific = {bird: info["scientificName"] for bird, info in taxa.items()}
    DETAIL_DIR.mkdir(exist_ok=True)
    counts = Counter()
    year_counts = Counter()
    month_counts = Counter()
    seen = set()
    duplicate_count = 0
    writers, handles, paths = {}, {}, {}
    for task in manifest.get("completed", []):
        task_dir = RAW_DIR / f"{task['bird']}__{task['region']}__{task['year']}"
        for page_path in sorted(task_dir.glob("month-*__offset-*.json")):
            page = json.loads(page_path.read_text(encoding="utf-8"))
            for row in page.get("_gbif_response", {}).get("results", []):
                bird, region = task["bird"], task["region"]
                if (bird, region) not in expected or not value(row, "decimalLatitude") or not value(row, "decimalLongitude"):
                    continue
                record_id = value(row, "occurrenceID", "gbifID", "key")
                unique_key = (bird, region, record_id)
                if record_id and unique_key in seen:
                    duplicate_count += 1
                    continue
                if record_id:
                    seen.add(unique_key)
                event_date = value(row, "eventDate")
                parts = event_date[:10].split("-") if event_date else []
                year = parts[0] if len(parts) == 3 else value(row, "year")
                month = parts[1] if len(parts) == 3 else value(row, "month")
                if bird not in writers:
                    path = DETAIL_DIR / f"{bird}.csv"
                    handle = path.open("w", encoding="utf-8-sig", newline="")
                    writers[bird] = csv.DictWriter(handle, fieldnames=FIELDS)
                    writers[bird].writeheader()
                    handles[bird], paths[bird] = handle, path
                record = {
                    "鸟种": bird, "学名": scientific[bird], "地区": region, "年份": year, "月份": month, "日期": event_date,
                    "纬度": value(row, "decimalLatitude"), "经度": value(row, "decimalLongitude"), "具体地点": value(row, "locality"),
                    "坐标误差米": value(row, "coordinateUncertaintyInMeters"), "occurrenceID": value(row, "occurrenceID"),
                    "gbifID": value(row, "gbifID", "key"), "datasetName": value(row, "datasetName"), "license": value(row, "license"),
                    "basisOfRecord": value(row, "basisOfRecord"), "occurrenceStatus": value(row, "occurrenceStatus"), "stateProvince": value(row, "stateProvince"),
                    "taxonKey": value(row, "taxonKey"), "datasetKey": value(row, "datasetKey"), "原始文件": str(page_path.relative_to(WORK)),
                }
                writers[bird].writerow(record)
                counts[(bird, region)] += 1
                year_counts[(bird, region, year)] += 1
                month_counts[(bird, region, year, month)] += 1
    for handle in handles.values():
        handle.close()
    checksum_path = OUT_DIR / "GBIF原始文件校验.csv"
    with checksum_path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["原始文件", "字节数", "SHA-256"])
        for path in sorted(RAW_DIR.glob("**/month-*__offset-*.json")):
            writer.writerow([str(path.relative_to(WORK)), path.stat().st_size, sha256(path)])
    workbook = xlsxwriter.Workbook(OUTPUT_XLSX, {"constant_memory": True})
    header = workbook.add_format({"bold": True, "font_color": "#FFFFFF", "bg_color": "#233B50", "border": 1, "align": "center", "valign": "vcenter"})
    text = workbook.add_format({"valign": "vcenter"})
    integer = workbook.add_format({"num_format": "0", "valign": "vcenter"})
    note = workbook.add_format({"text_wrap": True, "valign": "top"})
    birds_sheet = workbook.add_worksheet("40种鸟资料")
    birds_sheet.freeze_panes(1, 0)
    birds_sheet.write_row(0, 0, ["鸟种", "学名", "形态特征", "常见栖息环境", "观察提示", "原表地区"], header)
    regions_by_bird = {}
    for pair in pairs:
        regions_by_bird.setdefault(pair["bird"], []).append(pair["region"])
    for row_number, profile in enumerate(profiles, 1):
        birds_sheet.write_row(row_number, 0, [profile["name"], taxa[profile["name"]]["scientificName"], profile["traits"], profile["habitat"], profile["tip"], "、".join(regions_by_bird.get(profile["name"], []))], note)
    birds_sheet.set_column("A:B", 22)
    birds_sheet.set_column("C:E", 38)
    birds_sheet.set_column("F:F", 70)
    summary = workbook.add_worksheet("地区汇总")
    summary.freeze_panes(1, 0)
    summary.write_row(0, 0, ["鸟种", "学名", "地区", "2015-2025带坐标记录数", "状态"], header)
    for row_number, pair in enumerate(pairs, 1):
        complete = any(item["bird"] == pair["bird"] and item["region"] == pair["region"] for item in manifest.get("completed", []))
        status = "已下载" if complete else "未下载"
        if pair["region"] == "苏鲁交界":
            status = "缺少统一行政边界"
        summary.write_row(row_number, 0, [pair["bird"], scientific[pair["bird"]], pair["region"], counts[(pair["bird"], pair["region"])], status], text)
    summary.set_column("A:B", 18); summary.set_column("C:C", 14); summary.set_column("D:D", 22); summary.set_column("E:E", 20)
    monthly = workbook.add_worksheet("逐年逐月")
    monthly.freeze_panes(1, 0)
    monthly.write_row(0, 0, ["鸟种", "学名", "地区", "年份", "月份", "带坐标记录数"], header)
    row_number = 1
    for pair in pairs:
        for year in range(2015, 2026):
            for month in range(1, 13):
                n = month_counts[(pair["bird"], pair["region"], str(year), str(month))]
                monthly.write_row(row_number, 0, [pair["bird"], scientific[pair["bird"]], pair["region"], year, month, n], text)
                row_number += 1
    monthly.set_column("A:B", 18); monthly.set_column("C:C", 14); monthly.set_column("D:F", 14)
    index = workbook.add_worksheet("地点文件索引")
    index.write_row(0, 0, ["鸟种", "逐条地点 CSV", "记录行数", "说明"], header)
    for row_number, bird in enumerate(sorted(paths), 1):
        path = paths[bird]
        with path.open(encoding="utf-8-sig") as handle:
            line_count = sum(1 for _ in handle) - 1
        index.write_row(row_number, 0, [bird, str(path.relative_to(WORK)), line_count, "每行一条带坐标 GBIF 观测记录"], note)
    index.set_column("A:A", 18); index.set_column("B:B", 36); index.set_column("C:C", 14); index.set_column("D:D", 36)
    method = workbook.add_worksheet("数据来源与方法")
    method.write_row(0, 0, ["项目", "内容"], header)
    expected_task_count = sum(1 for pair in pairs if pair["region"] != "苏鲁交界" for _ in range(11))
    completed_task_count = len({(item.get("bird"), item.get("region"), item.get("year")) for item in manifest.get("completed", [])})
    notes = [("来源", "GBIF occurrence search API"), ("下载代码", "gbif_download.py，逐页保存 GBIF API 原始 JSON"), ("处理代码", "gbif_process.py，只读取 gbif_raw 本地文件"), ("年份", "2015—2025，含首尾年份"), ("筛选", "HUMAN_OBSERVATION、PRESENT、hasCoordinate=true"), ("去重", f"按 occurrenceID、gbifID 或 GBIF key 去重，跳过 {duplicate_count} 条重复记录"), ("具体地点", "保留 GBIF 的 locality 原值。编号式 locality 没有被改写成地名"), ("苏鲁交界", "没有统一 GBIF 行政边界，未下载并在汇总中标注"), ("任务覆盖", f"已完成 {completed_task_count} / {expected_task_count} 个鸟种、地区、年份任务。只有全部任务完成后才可作为最终完整表"), ("生成时间", datetime.now(timezone.utc).isoformat())]
    for row_number, item in enumerate(notes, 1):
        method.write_row(row_number, 0, list(item), note)
    method.set_column("A:A", 18); method.set_column("B:B", 110)
    workbook.close()
    print(f"已生成 {OUTPUT_XLSX}")
    print(f"逐条地点数据在 {DETAIL_DIR}")
    print(f"原始文件校验表在 {checksum_path}")


if __name__ == "__main__":
    main()
