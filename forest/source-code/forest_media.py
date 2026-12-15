"""Prepare locally attributed photo assets and the cover title for static hosting."""
import base64
import json
import shutil
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

work = Path(__file__).resolve().parent
site = work.parent / "outputs/forest"
site.mkdir(exist_ok=True)

def as_url(image, quality):
    buffer = BytesIO()
    image.save(buffer, format="WEBP", quality=quality, method=6)
    return "data:image/webp;base64," + base64.b64encode(buffer.getvalue()).decode()

forest = Image.open(work / "canopy.jpg").convert("RGB")
forest.thumbnail((2050, 1500))
a = np.asarray(forest, dtype=float)
# Neutralize the purple cast and preserve the warm light behind the mist.
luma = (a @ [0.26, 0.62, 0.12]).clip(0,255) / 255
r,g,b = a.transpose(2,0,1)
tone = np.array([np.interp(luma,[0,.18,.32,.5,.75,1],curve) for curve in
                 [[2,9,29,78,167,255],[14,32,63,116,180,249],[13,27,46,86,141,212]]])
tone[0] += (r-g)*.23
tone[1] += (g-r)*.15
tone[2] += (b-g)*.25
forest = Image.fromarray(tone.transpose(1,2,0).clip(0,255).astype("uint8"))
forest.resize((900,600)).save(work/"tinted.jpg",quality=90)

title = Image.new("RGBA",(1700,440))
draw = ImageDraw.Draw(title)
font = ImageFont.truetype(work/"calligraphy.ttf",382)
for i,c in enumerate("林间寻鸟"):
    draw.text((i*409+25,[18,40,4,25][i]),c,font=font,fill="#fff9e2")
title = title.crop(title.getbbox())
title.resize((560,round(560*title.height/title.width))).save(work/"title.png")
cover = '.forest { background-image:url("' + as_url(forest,82) + '") }\n'
cover += '.lettering { aspect-ratio:' + str(title.width) + '/' + str(title.height) + ';background-image:url("' + as_url(title,93) + '") }'
(site/"cover.css").write_text(cover)
for name in ("fflate.js","fflate-LICENSE.txt","brush-license.txt"):
    shutil.copy(work/name,site/name)

def read(path):
    return json.loads((work/path).read_text())

catalogs = {name:read(name+".json") for name in ["photo_options","photo_extra"]}
sheet = Image.new("RGB",(900,960))
for i,profile in enumerate(read("final_data.json")["profiles"],1):
    meta = profile["photo"]
    if meta.get("key"):
        folder, = [key for key,catalog in catalogs.items()
                   if meta["page"] in [opt["page"] for opt in catalog.get(str(i),[])]]
        source, = (work/folder).glob(meta["key"]+".*")
    else:
        source, = (work/"thumbnails").glob(f"{i}.*")
    photo = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    photo.thumbnail((850,850))
    sheet.paste(ImageOps.fit(photo,(178,118)),(((i-1)%5)*180,((i-1)//5)*120))
    (site/f"photo-{i}.js").write_text(f"portrait({i},'{as_url(photo,78)}')\n")
sheet.save(work/"verified-pics.jpg")
