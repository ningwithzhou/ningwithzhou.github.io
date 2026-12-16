const $ = s => document.querySelector(s);
const { birds, sources, stats } = atlas;
const storage = (() => {
  try {
    const probe = "__forest_storage_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
})();
const memory = { species: 1, region: "", year: "all", month: "all", query: "", onlyFound: false, found: new Set(readStoredFound()), visible: 16 };
const cache = new Map();
const loadedPhotos = new Set();
const photoUrls = new Map();
const habitats = [
  { name: "林间", birds: [7, 8, 9, 10, 12, 13, 21, 28, 35, 37], className: "forest", subtitle: "循着林间微光，寻找藏在树丛里的小鸟。" },
  { name: "水边", birds: [4, 6, 11, 14, 15, 17, 20, 24, 30, 31], className: "water", subtitle: "沿着水岸寻找，在芦苇与浅滩间遇见鸟。", credit: "Fanghong · Baiyangdian Lake · 封面裁切", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/", source: "https://commons.wikimedia.org/wiki/File:Baiyangdian_Lake.JPG" },
  { name: "田野村落", birds: [1, 2, 3, 5, 16, 18, 19, 25, 27, 32], className: "fields", subtitle: "走近田埂与村庄，看看熟悉的邻居鸟。", credit: "Zicheng zic · 龙现村稻田 · 封面裁切", license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/", source: "https://commons.wikimedia.org/wiki/File:Rice_fields_of_Longxian_Village,_Fangshan,_Qingtian.jpg" },
  { name: "山地高原", birds: [22, 23, 26, 29, 33, 34, 36, 38, 39, 40], className: "mountains", subtitle: "沿山脊向上，在林缘与高原间继续寻鸟。", credit: "Jan Kranendonk · Tibetan Plateau landscape · 封面裁切", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/", source: "https://commons.wikimedia.org/wiki/File:Tibetan_Plateau_landscape.jpg" }
];
const journeyKey = "forest-journey-v1";
const journeyState = readJourneyState();
const photoObserver = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { photo(Number(entry.target.dataset.photo)); photoObserver.unobserve(entry.target); } }), {root:document.getElementById("birdList"),rootMargin:"140px"})
  : null;

const format = n => new Intl.NumberFormat("zh-CN").format(n || 0);
const escapeHtml = value => { const span = document.createElement("span"); span.textContent = value || ""; return span.innerHTML; };
function readStoredFound() {
  try { return JSON.parse(storage.getItem("forest-found") || "[]"); }
  catch { return []; }
}
function bird() { return birds.find(item => item.id === memory.species); }
function keyFor(area) { const item = bird(); return item.id + "-" + item.regions.indexOf(area); }
function showPortrait(id, url) {
  photoUrls.set(id, url);
  document.querySelectorAll('[data-photo="' + id + '"]').forEach(image => {
    image.src = url;
    image.classList.add("loaded");
  });
}
function photo(id) {
  const cachedUrl = photoUrls.get(id);
  if (cachedUrl) {
    document.querySelectorAll('[data-photo="' + id + '"]').forEach(image => {
      image.src = cachedUrl;
      image.classList.add("loaded");
    });
    return;
  }
  if (loadedPhotos.has(id)) return;
  loadedPhotos.add(id);
  const script = document.createElement("script");
  script.src = "photo-" + id + ".js";
  document.head.append(script);
}
window.portrait = showPortrait;
window.observations = (key, payload) => { try { const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0)); const rows = JSON.parse(new TextDecoder().decode(window.fflate.gunzipSync(bytes))); cache.set(key, rows); renderRecords(); } catch (error) { showToast("记录文件读取失败"); } };
function showToast(text) { const toast = $("#toast"); toast.textContent = text; toast.classList.add("show"); setTimeout(() => toast.classList.remove("show"), 2600); }
function availableAreas(item) { return item.regions.filter(area => obsIndex[item.id + "-" + item.regions.indexOf(area)]); }
function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}
function validOrder(order, expected) {
  if (!Array.isArray(order) || order.length !== expected.length) return false;
  const sortedOrder = [...order].sort((a, b) => a - b);
  const sortedExpected = [...expected].sort((a, b) => a - b);
  return sortedOrder.every((id, index) => id === sortedExpected[index]);
}
function readJourneyState() {
  try {
    const saved = JSON.parse(storage.getItem("forest-journey-v1") || "{}");
    const legacyStage = Math.max(0, Math.min(4, Number(saved.stage) || 0));
    const legacyStep = Math.max(0, Math.min(9, Number(saved.step) || 0));
    const storedFound = JSON.parse(storage.getItem("forest-found") || "[]").map(Number).filter(id => birds.some(item => item.id === id));
    const orders = habitats.map((habitat, index) => validOrder(saved.orders?.[index], habitat.birds) ? [...saved.orders[index]] : shuffled(habitat.birds));
    const progress = Array.isArray(saved.progress) && saved.progress.length === habitats.length
      ? saved.progress.map(value => Math.max(0, Math.min(10, Number(value) || 0)))
      : habitats.map((_, index) => index < legacyStage ? 10 : index === legacyStage ? legacyStep : 0);
    if (!Array.isArray(saved.progress) && storedFound.length) {
      habitats.forEach((habitat, index) => { progress[index] = habitat.birds.filter(id => storedFound.includes(id)).length; });
    }
    memory.found = new Set(storedFound.length ? storedFound : habitats.flatMap((habitat, index) => orders[index].slice(0, progress[index])));
    const active = Math.max(0, Math.min(habitats.length - 1, Number(saved.active) || 0));
    const pendingBird = birds.some(item => item.id === Number(saved.pendingBird)) ? Number(saved.pendingBird) : null;
    return { active, progress, pendingBird, orders };
  } catch {
    memory.found = new Set();
    return { active: 0, progress: habitats.map(() => 0), pendingBird: null, orders: habitats.map(habitat => shuffled(habitat.birds)) };
  }
}
function saveJourneyState() {
  storage.setItem(journeyKey, JSON.stringify({ active: journeyState.active, progress: journeyState.progress, pendingBird: journeyState.pendingBird, orders: journeyState.orders }));
}
function renderAdventure() {
  const stage = habitats[journeyState.active];
  const cover = $("#cover");
  const points = $("#forestArt");
  points.innerHTML = "";
  const allComplete = journeyState.progress.every(value => value === 10);
  $("#habitatNav").innerHTML = habitats.map((habitat, index) => '<button class="habitat-tab ' + (index === journeyState.active ? "active" : "") + '" data-habitat="' + index + '" aria-current="' + (index === journeyState.active ? "page" : "false") + '">' + escapeHtml(habitat.name) + '<small>' + journeyState.progress[index] + '/10</small></button>').join("");
  if (allComplete) {
    cover.className = "cover forest journey-complete";
    cover.dataset.habitat = "complete";
    $("#coverCredit").hidden = true;
    $("#journeyEyebrow").innerHTML = '<i class="ph ph-compass"></i> 中国常见鸟类&nbsp;&nbsp; / &nbsp;&nbsp;寻鸟完成';
    $("#journeySubtitle").textContent = "四段旅程，四十次相遇。你已走过林间、水岸、田野与山地。";
    $("#journeyInstruction").textContent = "所有寻鸟地点都已点亮";
    $("#journeyProgress").textContent = "40 / 40 · 寻鸟完成";
    $("#coverIntro").hidden = journeyState.pendingBird !== null;
    if (journeyState.pendingBird === null) {
      const discovered = birds.filter(item => memory.found.has(item.id));
      $("#foundNumber").textContent = String(discovered.length).padStart(2, "0");
      $("#foundChips").innerHTML = discovered.map(item => '<button class="found-chip" data-seen-bird="' + item.id + '" title="查看 ' + escapeHtml(item.name) + ' 图鉴">' + escapeHtml(item.name) + '</button>').join("");
    }
    if (journeyState.pendingBird !== null) {
      const item = birds.find(candidate => candidate.id === journeyState.pendingBird);
      $("#birdPop").className = "bird-pop reveal";
      $("#birdPop").innerHTML = '<span>NEW SIGHTING / 40 / 40</span><strong>' + escapeHtml(item.name) + '</strong><i>' + escapeHtml(item.latin) + '</i><button id="openEncounter">查看这只鸟的图鉴与观测记录 →</button>';
      return;
    }
    $("#birdPop").classList.remove("reveal");
    return;
  }
  $("#coverIntro").hidden = true;
  cover.className = "cover " + (stage.className === "forest" ? "forest" : "journey-landscape journey-" + stage.className);
  cover.dataset.habitat = stage.className;
  const coverCredit = $("#coverCredit");
  if (stage.credit) {
    $("#coverCreditSource").href = stage.source;
    $("#coverCreditSource").textContent = stage.credit;
    $("#coverCreditLicense").href = stage.licenseUrl;
    $("#coverCreditLicense").textContent = stage.license;
    coverCredit.hidden = false;
  } else {
    coverCredit.hidden = true;
  }
  $("#journeyEyebrow").innerHTML = '<i class="ph ph-compass"></i> 寻鸟之旅&nbsp;&nbsp; / &nbsp;&nbsp;' + (journeyState.active + 1) + ' · ' + stage.name;
  $("#journeySubtitle").textContent = stage.subtitle;
  const step = journeyState.progress[journeyState.active];
  $("#journeyInstruction").innerHTML = step < 10 ? '寻找第 ' + (step + 1) + ' / 10 只鸟' : '本场景已完成，可以切换到其他寻鸟地点';
  $("#journeyProgress").textContent = stage.name + " · " + step + " / 10";
  if (journeyState.pendingBird !== null) {
    const item = birds.find(candidate => candidate.id === journeyState.pendingBird);
    $("#birdPop").className = "bird-pop reveal";
    $("#birdPop").innerHTML = '<span>NEW SIGHTING / ' + memory.found.size + ' / 40</span><strong>' + escapeHtml(item.name) + '</strong><i>' + escapeHtml(item.latin) + '</i><button id="openEncounter">查看这只鸟的图鉴与观测记录 →</button>';
    return;
  }
  $("#birdPop").classList.remove("reveal");
  if (step < 10) {
    const positions = [[12,24],[82,26],[88,42],[88,60],[78,75],[53,78],[16,68],[70,23],[36,82],[90,20]];
    positions.forEach((position, index) => {
      const point = document.createElement("button");
      const birdId = journeyState.orders[journeyState.active][index];
      const targetBird = birds.find(candidate => candidate.id === birdId);
      point.className = "light-dot" + (index < step ? " used" : index > step ? " waiting" : " current");
      point.style.left = position[0] + "%";
      point.style.top = position[1] + "%";
      point.disabled = index !== step;
      point.setAttribute("aria-label", index === step ? "寻找" + targetBird.name : index < step ? "已发现" + targetBird.name : "待寻找的鸟");
      point.innerHTML = '<img data-photo="' + birdId + '" alt="' + escapeHtml(targetBird.name) + '" loading="lazy">';
      points.append(point);
      photo(birdId);
      if (index === step) point.onclick = revealNextBird;
    });
  }
}
function revealNextBird() {
  const stage = habitats[journeyState.active];
  if (!stage || journeyState.pendingBird !== null) return;
  document.querySelectorAll("#forestArt .light-dot").forEach(point => { point.disabled = true; });
  const step = journeyState.progress[journeyState.active];
  const item = birds.find(candidate => candidate.id === journeyState.orders[journeyState.active][step]);
  if (!item) return;
  journeyState.pendingBird = item.id;
  journeyState.progress[journeyState.active] += 1;
  memory.found.add(item.id);
  storage.setItem("forest-found", JSON.stringify([...memory.found]));
  saveJourneyState();
  $("#birdPop").className = "bird-pop reveal";
  $("#birdPop").innerHTML = '<span>NEW SIGHTING / ' + memory.found.size + ' / 40</span><strong>' + escapeHtml(item.name) + '</strong><i>' + escapeHtml(item.latin) + '</i><button id="openEncounter">查看这只鸟的图鉴与观测记录 →</button>';
}
function openEncounter() {
  if (journeyState.pendingBird === null) return;
  const item = birds.find(candidate => candidate.id === journeyState.pendingBird);
  journeyState.pendingBird = null;
  saveJourneyState();
  selectBird(item.id);
  $("#guide").hidden = false;
  $("#guide").scrollIntoView({ behavior: "smooth" });
}
function selectBird(id) { memory.species = id; const item = bird(); const available = availableAreas(item); if (!available.includes(memory.region)) memory.region = available[0] || item.regions[0] || ""; memory.year = "all"; memory.month = "all"; memory.visible = 16; renderAll(); }
function renderProvince() { const areas = [...new Set(birds.flatMap(item => item.regions))].filter(area => area !== "苏鲁交界").sort((a,b) => a.localeCompare(b, "zh-CN")); $("#province").innerHTML = '<option value="">全部地区</option>' + areas.map(area => '<option value="' + escapeHtml(area) + '">' + escapeHtml(area) + "</option>").join(""); $("#province").value = memory.region; }
function renderList() { const query = memory.query.toLocaleLowerCase(); const rows = birds.filter(item => (!query || (item.name + item.latin).toLocaleLowerCase().includes(query)) && (!memory.region || item.regions.includes(memory.region)) && (!memory.onlyFound || memory.found.has(item.id))); $("#visibleCount").textContent = rows.length; $("#seenFilter").classList.toggle("active", memory.onlyFound); $("#seenFilter").setAttribute("aria-pressed", String(memory.onlyFound)); $("#birdList").innerHTML = rows.map(item => '<button class="bird-row ' + (item.id === memory.species ? "selected" : "") + '" data-bird="' + item.id + '"><span class="thumb"><img data-photo="' + item.id + '" alt="" loading="lazy"><b>' + String(item.id).padStart(2,"0") + '</b></span><span><strong>' + escapeHtml(item.name) + "</strong><i>" + escapeHtml(item.latin) + "</i></span><em>" + (memory.found.has(item.id) ? "已发现" : "") + "</em></button>").join("") || '<div class="empty-filter">没有匹配的鸟</div>'; document.querySelectorAll("#birdList img[data-photo]").forEach(image => photoObserver ? photoObserver.observe(image) : photo(Number(image.dataset.photo))); }
function renderCard() {
  const item = bird();
  const seen = memory.found.has(item.id);
  const regions = item.regions.map(area => '<button data-area="' + escapeHtml(area) + '">' + escapeHtml(area) + '</button>').join("");
  $("#speciesCard").innerHTML = '<div class="species-photo"><img data-photo="' + item.id + '" alt="' + escapeHtml(item.name) + '"><span>FIELD SPECIMEN / ' + String(item.id).padStart(2, "0") + '</span><small><a href="' + escapeHtml(item.photo.page || "https://www.inaturalist.org") + '" target="_blank" rel="noopener">' + escapeHtml(item.photo.attribution || "图片信息见 iNaturalist") + " · " + escapeHtml(item.photo.license || "授权信息") + '</a></small></div><div class="species-info"><b class="stamp ' + (seen ? "visible" : "") + '">' + (seen ? "已发现" : "待发现") + '</b><h2>' + escapeHtml(item.name) + '</h2><i>' + escapeHtml(item.latin) + '</i><div class="facts"><div><span>识别特征</span><p>' + escapeHtml(item.traits) + '</p></div><div><span>常见栖息地</span><p>' + escapeHtml(item.habitat) + '</p></div><div><span>观察提示</span><p>' + escapeHtml(item.tip) + '</p></div></div><div class="tags">' + regions + '</div><a class="external" href="' + escapeHtml(item.ebird) + '" target="_blank" rel="noopener">更多物种资料 ↗</a></div>';
  photo(item.id);
  const areas = availableAreas(item);
  $("#recordRegion").innerHTML = areas.length ? areas.map(area => '<option value="' + escapeHtml(area) + '">' + escapeHtml(area) + '</option>').join("") : '<option value="">记录待补充</option>';
  $("#recordRegion").value = memory.region;
  const years = Object.keys(item.years[memory.region] || {}).sort();
  $("#recordYear").innerHTML = '<option value="all">全部年份 · 2015—2025</option>' + years.map(year => '<option value="' + year + '">' + year + " 年</option>").join("");
  $("#recordYear").value = memory.year;
  const meta = obsIndex[keyFor(memory.region)];
  $("#recordPill").textContent = meta ? format(meta.count) + " 条样本记录" : "待补充";
}
function renderMap(rows) { const svg = $("#map"); const stride=Math.max(1,Math.ceil(rows.length/1500)); const visible=rows.filter((_,index)=>index%stride===0).slice(0,1500); const width = 540, height = 350, left = 25, top = 12, lonMin = 73, lonMax = 135, latMin = 18, latMax = 54; const project = point => [left + (point[0] - lonMin) / (lonMax - lonMin) * width, top + (latMax - point[1]) / (latMax - latMin) * height]; const shapes = window.regions.features.map(feature => { const polygons = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates; const d = polygons.flatMap(poly => poly.map(ring => ring.map((point,index) => { const [x,y]=project(point); return (index ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2); }).join("") + "Z")).join(""); return '<path d="' + d + '" class="province-shape ' + (feature.properties.zh === memory.region ? "area-active" : "") + '"><title>' + escapeHtml(feature.properties.zh) + '</title></path>'; }).join(""); const dots = visible.map(row => {const [x,y]=project([Number(row[3]),Number(row[2])]);return '<circle class="map-point" cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="1.25"><title>' + escapeHtml(row[0] + " · " + row[2] + ", " + row[3]) + '</title></circle>';}).join(""); svg.setAttribute("viewBox","0 0 590 380"); svg.innerHTML = shapes + dots; $("#mapCoordinateNote").textContent = visible.length ? "地图显示 " + format(visible.length) + " 条样本坐标" : "本筛选没有坐标"; }
function renderTimeCharts(rows) { const yearly = new Map(), monthly = new Array(12).fill(0); rows.forEach(row => { const year=row[0].slice(0,4); yearly.set(year,(yearly.get(year)||0)+1); if(memory.year==="all"||memory.year===year)monthly[Number(row[0].slice(5,7))-1]+=1; }); const max=Math.max(1,...yearly.values()); $("#yearChart").innerHTML=Array.from({length:11},(_,i)=>String(2015+i)).map(year=>'<button class="year-bar '+(memory.year===year?"chosen":"")+' '+(yearly.has(year)?"has-data":"")+'" data-year="'+year+'" title="'+year+' 年，'+format(yearly.get(year)||0)+' 条样本"><span style="height:'+Math.max(yearly.has(year)?4:1,Math.round((yearly.get(year)||0)/max*100))+'%"></span><b>'+year.slice(2)+'</b></button>').join(""); $("#monthChartTitle").textContent=(memory.year==="all"?"全部年份":memory.year+" 年")+"的逐月记录"; const top=Math.max(1,...monthly); $("#monthChart").innerHTML=monthly.map((count,index)=>'<button class="month-bar '+(memory.month===String(index+1).padStart(2,"0")?"chosen":"")+' '+(count?"has-data":"")+'" data-month="'+String(index+1).padStart(2,"0")+'" title="'+(index+1)+' 月 · '+format(count)+' 条"><span style="height:'+Math.max(count?4:1,Math.round(count/top*100))+'%"></span><b>'+(index+1)+'月</b></button>').join(""); }
function renderRecords() {
  const meta = obsIndex[keyFor(memory.region)];
  if (!meta) {
    $("#recordList").innerHTML = '<div class="empty-record">这个地区的逐条记录还在待补充列表中。<small>可以先从图鉴中选择其他地区。</small></div>';
    $("#activeCount").textContent = "0";
    $("#loadMore").hidden = true;
    renderMap([]);
    renderTimeCharts([]);
    return;
  }
  const key = keyFor(memory.region);
  if (!cache.has(key)) {
    const script = document.createElement("script");
    script.src = meta.file;
    script.onerror = () => showToast("记录文件载入失败");
    document.body.append(script);
    $("#recordList").innerHTML = '<div class="loading-record">正在打开观测记录…</div>';
    return;
  }
  const sourceRows = cache.get(key);
  const selectedYear = memory.year;
  const yearRows = sourceRows.filter(row => selectedYear === "all" || row[0].slice(0, 4) === selectedYear);
  renderTimeCharts(sourceRows);
  const visibleRows = yearRows.filter(row => memory.month === "all" || row[0].slice(5, 7) === memory.month);
  const shown = visibleRows.slice(0, memory.visible);
  $("#activeCount").textContent = format(visibleRows.length);
  $("#recordList").innerHTML = shown.map(row => {
    const dataset = sources[row[9]] || [];
    const place = row[5] || "未提供行政区";
    const locality = row[4] ? "原始地点：" + row[4] : "GBIF 未提供原始地点";
    const uncertainty = row[8] ? "坐标误差 ±" + format(row[8]) + " m" : "坐标误差未提供";
    return '<article class="record-row"><div class="date"><b>' + row[0].slice(0, 4) + '</b><strong>' + row[0].slice(5).replace("-", " / ") + '</strong><small>' + escapeHtml(row[1] || "未记录时刻") + '</small></div><div class="place"><b>' + escapeHtml(place) + '</b><span>' + escapeHtml(locality) + '</span><small>数据集：' + escapeHtml(dataset[0] || "GBIF") + ' · ' + escapeHtml(uncertainty) + '</small></div><div class="coords"><a href="https://www.openstreetmap.org/?mlat=' + row[2] + '&mlon=' + row[3] + '#map=13/' + row[2] + '/' + row[3] + '" target="_blank" rel="noopener">' + Number(row[2]).toFixed(5) + '° N<br>' + Number(row[3]).toFixed(5) + '° E ↗</a><small><a href="https://www.gbif.org/occurrence/' + escapeHtml(row[6]) + '" target="_blank" rel="noopener">GBIF 记录 · ' + escapeHtml(row[6]) + '</a></small></div></article>';
  }).join("") || '<div class="empty-record">所选年份没有匹配记录。</div>';
  $("#loadMore").hidden = shown.length >= visibleRows.length;
  $("#recordCaption").textContent = memory.region + " · " + format(visibleRows.length) + " 条已取得样本记录。记录按日期从近到远排列。";
  renderMap(visibleRows);
}
function renderAll() { renderProvince(); renderList(); renderCard(); renderRecords(); }
$("#birdList").addEventListener("click", event => { const row = event.target.closest("[data-bird]"); if (row) selectBird(Number(row.dataset.bird)); });
$("#birdSearch").addEventListener("input", event => { memory.query = event.target.value; renderList(); });
$("#province").addEventListener("change", event => { memory.region = event.target.value; const rows = birds.filter(item => !memory.region || item.regions.includes(memory.region)); if (rows.length && !rows.some(item => item.id === memory.species)) selectBird(rows[0].id); else renderAll(); });
$("#recordRegion").addEventListener("change", event => { memory.region = event.target.value; memory.year = "all"; memory.month="all"; renderAll(); });
$("#recordYear").addEventListener("change", event => { memory.year = event.target.value; memory.month = "all"; memory.visible = 16; renderCard(); renderRecords(); });
$("#yearChart").addEventListener("click", event => { const button=event.target.closest("[data-year]"); if (!button) return; memory.year=memory.year===button.dataset.year?"all":button.dataset.year; memory.month="all"; memory.visible=16; renderCard(); renderRecords(); });
$("#monthChart").addEventListener("click", event => { const button=event.target.closest("[data-month]"); if (!button) return; memory.month=memory.month===button.dataset.month?"all":button.dataset.month; memory.visible=16; renderRecords(); });
$("#speciesCard").addEventListener("click", event => { const button = event.target.closest("[data-area]"); if (button) { memory.region = button.dataset.area; renderAll(); } });
$("#resetFilters").onclick = () => { memory.query = ""; memory.region = ""; memory.onlyFound = false; $("#birdSearch").value = ""; renderAll(); };
$("#seenFilter").onclick = () => { memory.onlyFound = !memory.onlyFound; renderList(); };
$("#loadMore").onclick = () => { memory.visible += 16; renderRecords(); };
$("#birdPop").addEventListener("click", event => { if (event.target.closest("#openEncounter")) openEncounter(); });
$("#foundChips").addEventListener("click", event => {
  const chip = event.target.closest("[data-seen-bird]");
  if (!chip) return;
  memory.onlyFound = true;
  selectBird(Number(chip.dataset.seenBird));
  $("#guide").hidden = false;
  $("#guide").scrollIntoView({ behavior: "smooth" });
});
$("#enterGuide").onclick = () => {
  memory.onlyFound = true;
  const firstFound = birds.find(item => memory.found.has(item.id));
  if (firstFound) selectBird(firstFound.id);
  $("#guide").hidden = false;
  $("#guide").scrollIntoView({ behavior: "smooth" });
};
function restartJourney() {
  if (!window.confirm("重新开始会清除本次已发现进度，并为每个场景重新随机排列鸟种。要继续吗？")) return;
  journeyState.active = 0;
  journeyState.progress = habitats.map(() => 0);
  journeyState.pendingBird = null;
  journeyState.orders = habitats.map(habitat => shuffled(habitat.birds));
  memory.found.clear();
  memory.onlyFound = false;
  storage.removeItem("forest-found");
  saveJourneyState();
  $("#guide").hidden = true;
  renderAdventure();
  $("#cover").scrollIntoView({ behavior: "smooth" });
}
$("#restartJourney").onclick = restartJourney;
$("#restartLocal").onclick = restartJourney;
$("#habitatNav").addEventListener("click", event => {
  const tab = event.target.closest("[data-habitat]");
  if (!tab) return;
  journeyState.active = Number(tab.dataset.habitat);
  journeyState.pendingBird = null;
  saveJourneyState();
  renderAdventure();
});
$("#backCover").onclick = () => {
  $("#guide").hidden = true;
  renderAdventure();
  $("#cover").scrollIntoView({ behavior: "smooth" });
};
$("#guide .nav-brand").addEventListener("click", event => {
  event.preventDefault();
  $("#guide").hidden = true;
  renderAdventure();
  $("#cover").scrollIntoView({ behavior: "smooth" });
});
if (!memory.region) memory.region = availableAreas(bird())[0] || bird().regions[0] || "";
saveJourneyState();
renderAll();
renderAdventure();
