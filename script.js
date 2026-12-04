const GITHUB_USER = "anicet9559";
const GITHUB_REPO = "photos";
const FOLDER = "webp";

const galleryEl = document.getElementById("gallery");
const filterBtns = document.querySelectorAll(".filter-btn");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const photoCounter = document.getElementById("photo-counter");

const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbTitle = document.getElementById("lb-title");
const lbLatin = document.getElementById("lb-latin");
const lbMeta = document.getElementById("lb-meta");
const lbExif = document.getElementById("lb-exif");
const lbDownloadBtn = document.getElementById("lb-download");

const MOIS_FR = {
  "01": "Janv.", "02": "Févr.", "03": "Mars", "04": "Avr.",
  "05": "Mai", "06": "Juin", "07": "Juil.", "08": "Août",
  "09": "Sept.", "10": "Oct.", "11": "Nov.", "12": "Déc."
};

const CATEGORIES = {
  ciel: ["lune", "soleil", "etoile", "ciel", "nuage", "paysage", "coucher"],
  faune: ["renard", "chevreuil", "lapin", "ecureuil", "insecte", "papillon", "libellule", "grenouille"]
};

const LATIN_NAMES = [
  { keys: ["martin pecheur", "martinp"], latin: "Alcedo atthis" },
  { keys: ["heron cendre", "heron"], latin: "Ardea cinerea" },
  { keys: ["rougegorge"], latin: "Erithacus rubecula" },
  { keys: ["tourterelle turque", "tourterelle"], latin: "Streptopelia decaocto" },
  { keys: ["geai des chenes", "geai"], latin: "Garrulus glandarius" },
  { keys: ["pie bavarde", "pie"], latin: "Pica pica" },
  { keys: ["faucon crecerelle", "faucon"], latin: "Falco tinnunculus" },
  { keys: ["mesange bleue"], latin: "Cyanistes caeruleus" },
  { keys: ["mesange charbonniere", "mesange"], latin: "Parus major" },
  { keys: ["cygne tubercule", "cygne"], latin: "Cygnus olor" },
  { keys: ["lapin de garenne", "lapin"], latin: "Oryctolagus cuniculus" },
  { keys: ["chouette hulotte", "chouette"], latin: "Strix aluco" },
  { keys: ["lune"], latin: "Selene — Satellite naturel" }
];

let allPhotos = [];
let currentList = [];
let currentIndex = 0;
let activeFilter = "all";
let searchQuery = "";
let sortMode = "recent";
let mapInstance = null;

// Blocage du clic droit et du glisser-déposer sur toutes les images
document.addEventListener("contextmenu", e => {
  if (e.target.tagName === "IMG" || e.target.closest(".photo-card") || e.target.closest(".lb-content")) {
    e.preventDefault();
  }
});

document.addEventListener("dragstart", e => {
  if (e.target.tagName === "IMG") {
    e.preventDefault();
  }
});

function stripAccents(str) {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function getLatinName(title) {
  const clean = stripAccents(title);
  const found = LATIN_NAMES.find(entry => entry.keys.some(k => clean.includes(k)));
  return found ? found.latin : "";
}

function guessCategory(nameLower) {
  const clean = stripAccents(nameLower);
  for (const [cat, keywords] of Object.entries(CATEGORIES)) {
    if (keywords.some(k => clean.includes(k))) return cat;
  }
  return "oiseaux";
}

function parseFilename(filename, exifMap) {
  const normName = filename.normalize("NFC");
  const base = normName.replace(/\.[^/.]+$/, "");
  const match = base.match(/^(\d{4})(\d{2})(\d{2})-(.+)$/);
  let dateStr = "2026";
  let rawName = base;

  if (match) {
    const [, year, month, , species] = match;
    dateStr = `${MOIS_FR[month] || month} ${year}`;
    rawName = species;
  }

  // Découpe stricte uniquement entre minuscule Unicode (\p{Ll}) et majuscule Unicode (\p{Lu})
  const title = rawName
    .normalize("NFC")
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/\d+$/, "")
    .trim();

  const finalTitle = title.charAt(0).toUpperCase() + title.slice(1);
  const meta = exifMap[normName] || {};
  const cleanExif = (meta.exif || "")
    .replace(/DSC-RX10M4/gi, "Sony RX10 IV")
    .replace(/NIKON CORPORATION NIKON D90/gi, "Nikon D90");

  return {
    file: filename,
    normFile: normName,
    title: finalTitle,
    latin: getLatinName(finalTitle),
    category: guessCategory(finalTitle),
    location: dateStr,
    exif: cleanExif,
    focal: meta.focal || 0,
    blur: meta.blur || ""
  };
}

async function loadPortfolio() {
  try {
    const [filesRes, exifRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${FOLDER}`),
      fetch("exif-data.json?t=" + Date.now()).catch(() => null)
    ]);

    if (!filesRes.ok) throw new Error("Impossible de lire le dossier GitHub");
    const files = await filesRes.json();
    const exifMap = (exifRes && exifRes.ok) ? await exifRes.json() : {};

    allPhotos = files
      .filter(f => f.type === "file" && /\.(webp|jpe?g|png)$/i.test(f.name))
      .map(f => parseFilename(f.name, exifMap));

    applyFiltersAndRender();
  } catch (err) {
    console.error(err);
    galleryEl.innerHTML = `<p style="text-align:center;color:#9aa0a6;">Aucune photo trouvée dans le dossier ${FOLDER}/.</p>`;
  }
}

function applyFiltersAndRender() {
  let list = [...allPhotos];

  if (activeFilter !== "all") {
    list = list.filter(p => p.category === activeFilter);
  }

  if (searchQuery.trim() !== "") {
    const q = stripAccents(searchQuery.trim());
    list = list.filter(p =>
      stripAccents(p.title).includes(q) ||
      stripAccents(p.latin).includes(q) ||
      stripAccents(p.location).includes(q)
    );
  }

  if (sortMode === "recent") {
    list.sort((a, b) => b.normFile.localeCompare(a.normFile));
  } else if (sortMode === "oldest") {
    list.sort((a, b) => a.normFile.localeCompare(b.normFile));
  } else if (sortMode === "focal") {
    list.sort((a, b) => (b.focal - a.focal) || b.normFile.localeCompare(a.normFile));
  }

  currentList = list;
  photoCounter.textContent = `${list.length} photographie${list.length > 1 ? "s" : ""}`;

  galleryEl.innerHTML = currentList.map((photo, index) => `
    <article class="photo-card" data-index="${index}" ${photo.blur ? `style="background-image:url('${photo.blur}')"` : ""}>
      <img src="${FOLDER}/${encodeURIComponent(photo.file)}" alt="${photo.title}" loading="lazy" onload="this.classList.add('loaded')">
      <div class="card-overlay">
        <span class="card-title">${photo.title}</span>
        ${photo.latin ? `<span class="card-latin">${photo.latin}</span>` : ""}
        <span class="card-meta">${photo.location}</span>
        ${photo.exif ? `<span class="card-exif">${photo.exif}</span>` : ""}
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".photo-card").forEach(card => {
    card.addEventListener("click", () => openLightbox(Number(card.dataset.index)));
  });
}

filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    applyFiltersAndRender();
  });
});

searchInput.addEventListener("input", e => {
  searchQuery = e.target.value;
  applyFiltersAndRender();
});

sortSelect.addEventListener("change", e => {
  sortMode = e.target.value;
  applyFiltersAndRender();
});

function openLightbox(index) {
  currentIndex = index;
  updateLightbox();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function updateLightbox() {
  const photo = currentList[currentIndex];
  lbImg.src = `${FOLDER}/${encodeURIComponent(photo.file)}`;
  lbImg.alt = photo.title;
  lbTitle.textContent = photo.title;
  lbLatin.textContent = photo.latin ? `(${photo.latin})` : "";
  lbMeta.textContent = photo.location;
  lbExif.textContent = photo.exif || "";
}

function showPrev() {
  currentIndex = (currentIndex - 1 + currentList.length) % currentList.length;
  updateLightbox();
}

function showNext() {
  currentIndex = (currentIndex + 1) % currentList.length;
  updateLightbox();
}

// Téléchargement avec incrustation discrète © zoubi en bas à droite
lbDownloadBtn.addEventListener("click", () => {
  const photo = currentList[currentIndex];
  if (!photo) return;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(img, 0, 0);

    // Taille légèrement plus petite (1.4 % de la largeur) avec z minuscule
    const fontSize = Math.max(14, Math.round(canvas.width * 0.014));
    const padding = Math.round(fontSize * 0.9);
    ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";

    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = Math.round(fontSize * 0.35);
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;

    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.fillText("© zoubi", canvas.width - padding, canvas.height - padding);

    canvas.toBlob(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = photo.normFile.replace(/\.webp$/i, "-zoubi.jpg");
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }, "image/jpeg", 0.92);
  };
  img.src = `${FOLDER}/${encodeURIComponent(photo.file)}`;
});

document.querySelector(".lb-close").addEventListener("click", closeLightbox);
document.querySelector(".lb-prev").addEventListener("click", showPrev);
document.querySelector(".lb-next").addEventListener("click", showNext);
lightbox.addEventListener("click", e => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", e => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showPrev();
  if (e.key === "ArrowRight") showNext();
});

document.getElementById("btn-gear").addEventListener("click", () => {
  document.getElementById("gear-drawer").classList.add("open");
});

document.getElementById("btn-map").addEventListener("click", () => {
  const modal = document.getElementById("map-modal");
  modal.classList.add("open");
  if (!mapInstance && typeof L !== "undefined") {
    mapInstance = L.map("spots-map").setView([50.64, 3.16], 8);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO"
    }).addTo(mapInstance);

    const spots = [
      { name: "Parc du Héron (Villeneuve-d'Ascq)", coords: [50.635, 3.168], desc: "Affût principal : Martin-pêcheur, Héron cendré, Rougegorge, Lapin de garenne." },
      { name: "Baie d'Authie / Berck-sur-Mer", coords: [50.405, 1.565], desc: "Littoral & oiseaux marins." },
      { name: "Massif du Mont-Blanc / Chamonix", coords: [45.923, 6.869], desc: "Faune alpine & paysages d'altitude." }
    ];

    spots.forEach(s => {
      L.circleMarker(s.coords, {
        radius: 9,
        color: "#4ea8de",
        fillColor: "#4ea8de",
        fillOpacity: 0.5
      }).addTo(mapInstance).bindPopup(`<strong>${s.name}</strong><br>${s.desc}`);
    });
  }
  setTimeout(() => { if (mapInstance) mapInstance.invalidateSize(); }, 150);
});

document.querySelectorAll("[data-close]").forEach(el => {
  el.addEventListener("click", () => {
    document.getElementById(el.dataset.close).classList.remove("open");
  });
});

loadPortfolio();
