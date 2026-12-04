import os
import re
import json
from PIL import Image, ExifTags

IMAGES_DIR = "images"
OUTPUT_FILE = "photos-data.js"

MOIS_FR = {
    "01": "Janv.", "02": "Févr.", "03": "Mars", "04": "Avr.",
    "05": "Mai", "06": "Juin", "07": "Juil.", "08": "Août",
    "09": "Sept.", "10": "Oct.", "11": "Nov.", "12": "Déc."
}

# Mots-clés pour classer automatiquement dans tes onglets
CATEGORIES = {
    "ciel": ["lune", "soleil", "etoile", "ciel", "nuage", "paysage", "coucher"],
    "faune": ["renard", "chevreuil", "lapin", "ecureuil", "insecte", "papillon", "libellule", "grenouille"]
}

def guess_category(name_lower):
    for cat, keywords in CATEGORIES.items():
        if any(k in name_lower for k in keywords):
            return cat
    return "oiseaux"

def format_title(raw_name):
    spaced = re.sub(r'(?<=[a-zà-ÿ])(?=[A-ZÀ-Ÿ])', ' ', raw_name)
    spaced = spaced.replace("-", " ").replace("_", " ").strip()
    return spaced.capitalize()

def get_exif_string(filepath):
    try:
        img = Image.open(filepath)
        exif_raw = img.getexif()
        if not exif_raw:
            return ""
        exif = {ExifTags.TAGS.get(k, k): v for k, v in exif_raw.items()}
        exif_ifd = exif_raw.get_ifd(0x8769)
        for k, v in exif_ifd.items():
            exif[ExifTags.TAGS.get(k, k)] = v

        parts = []
        if "FocalLength" in exif:
            parts.append(f"{int(round(float(exif['FocalLength'])))} mm")
        if "FNumber" in exif:
            fnum = float(exif["FNumber"])
            parts.append(f"f/{fnum:g}")
        if "ExposureTime" in exif:
            exp = float(exif["ExposureTime"])
            parts.append(f"1/{int(round(1/exp))}s" if 0 < exp < 1 else f"{exp:g}s")
        if "ISOSpeedRatings" in exif:
            iso = exif["ISOSpeedRatings"]
            if isinstance(iso, tuple):
                iso = iso[0]
            parts.append(f"ISO {iso}")
        return " • ".join(parts)
    except Exception:
        return ""

photos = []

if os.path.isdir(IMAGES_DIR):
    for filename in sorted(os.listdir(IMAGES_DIR), reverse=True):
        if not filename.lower().endswith((".webp", ".jpg", ".jpeg", ".png")):
            continue

        base = os.path.splitext(filename)[0]
        match = re.match(r"^(\d{4})(\d{2})(\d{2})-(.+)$", base)

        if match:
            year, month, day, raw_species = match.groups()
            date_str = f"{MOIS_FR.get(month, month)} {year}"
            title = format_title(raw_species)
        else:
            date_str = "2026"
            title = format_title(base)

        filepath = os.path.join(IMAGES_DIR, filename)
        photos.append({
            "file": filename,
            "title": title,
            "category": guess_category(title.lower()),
            "location": date_str,
            "exif": get_exif_string(filepath)
        })

with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    f.write("// Fichier généré automatiquement par maj.py\n")
    f.write("const photos = ")
    json.dump(photos, f, ensure_ascii=False, indent=2)
    f.write(";\n")

print(f"✅ {len(photos)} photos indexées dans {OUTPUT_FILE}")
