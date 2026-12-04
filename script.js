const GITHUB_USER = "anicet9559";
const GITHUB_REPO = "photos"; // ⚠️ Remplace par le nom exact de ton dépôt si différent
const FOLDER = "webp";

const galleryEl = document.getElementById("gallery");
const filterBtns = document.querySelectorAll(".filter-btn");
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbTitle = document.getElementById("lb-title");
const lbMeta = document.getElementById("lb-meta");
const lbExif = document.getElementById("lb-exif");

const MOIS_FR = {
  "01": "Janv.", "02": "Févr.", "03": "Mars", "04": "Avr.",
  "05": "Mai", "06": "Juin", "07": "Juil.", "08": "Août",
  "09": "Sept.", "10": "Oct.", "11": "Nov.", "12": "Déc."
};

const CATEGORIES = {
  ciel: ["lune", "soleil", "etoile", "ciel", "nuage", "paysage", "coucher"],
  faune: ["renard", "chevreuil", "lapin", "ecureuil", "insecte", "papillon", "libellule", "grenouille"]
};

let allPhotos = [];
let currentList = [];
let currentIndex = 0;

function guessCategory(nameLower) {
  for (const [cat, keywords] of Object.entries(CATEGORIES)) {
    if (keywords.some(k => nameLower.includes(k))) return cat;
  }
  return "oiseaux";
}

function parseFilename(filename) {
  const base = filename.replace(/\.[^/.]+$/, "");
  const match = base.match(/^(\d{4})(\d{2})(\d{2})-(.+)$/);
  let dateStr = "2026";
  let rawName = base;

  if (match) {
    const [, year, month, , species] = match;
    dateStr = `${MOIS_FR[month] || month} ${year}`;
    rawName = species;
  }

  const title = rawName
    .replace(/([a-zà-ÿ])([A-ZÀ-Ÿ])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .trim();

  return {
    file: filename,
    title: title.charAt(0).toUpperCase() + title.slice(1),
    category: guessCategory(title.toLowerCase()),
    location: dateStr
  };
}

// Récupère automatiquement la liste des images du dossier webp/ sur GitHub
async function loadPhotosFromGitHub() {
  try {
    const url = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${FOLDER}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Impossible de lire le dossier GitHub");
    const files = await res.json();

    allPhotos = files
      .filter(f => f.type === "file" && /\.(webp|jpe?g|png)$/i.test(f.name))
      .sort((a, b) => b.name.localeCompare(a.name)) // Plus récentes en premier
      .map(f => parseFilename(f.name));

    renderGallery();
  } catch (err) {
    console.error(err);
    galleryEl.innerHTML = `<p style="text-align:center;color:#9aa0a6;">Aucune photo trouvée dans le dossier ${FOLDER}/.</p>`;
  }
}

function renderGallery(filter = "all") {
  currentList = filter === "all"
    ? allPhotos
    : allPhotos.filter(p => p.category === filter);

  galleryEl.innerHTML = currentList.map((photo, index) => `
    <article class="photo-card" data-index="${index}">
      <img src="${FOLDER}/${encodeURIComponent(photo.file)}" alt="${photo.title}" loading="lazy">
      <div class="card-overlay">
        <span class="card-title">${photo.title}</span>
        <span class="card-meta">${photo.location}</span>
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
    renderGallery(btn.dataset.filter);
  });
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
  lbMeta.textContent = photo.location;
  lbExif.textContent = "";
}

function showPrev() {
  currentIndex = (currentIndex - 1 + currentList.length) % currentList.length;
  updateLightbox();
}

function showNext() {
  currentIndex = (currentIndex + 1) % currentList.length;
  updateLightbox();
}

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

loadPhotosFromGitHub();
