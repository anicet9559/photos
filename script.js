// Liste de tes photos : ajoute simplement un bloc par nouvelle photo
const photos = [
  {
    file: "20261124-MartinPecheurDEurope.webp",
    title: "Martin-pêcheur d'Europe",
    category: "oiseaux",
    location: "Parc du Héron • Nov. 2026",
    exif: "300 mm • f/5.6 • 1/1000s • ISO 800"
  },
  {
    file: "20261124-HéronCendré.webp",
    title: "Héron cendré",
    category: "oiseaux",
    location: "Parc du Héron • Nov. 2026",
    exif: "300 mm • f/5.6 • 1/800s • ISO 400"
  },
  {
    file: "20261201-GeaiDesChênes.webp",
    title: "Geai des chênes",
    category: "oiseaux",
    location: "Villeneuve-d'Ascq • Déc. 2026",
    exif: "300 mm • f/5.6 • 1/640s • ISO 800"
  },
  {
    file: "20261124-PieBavarde.webp",
    title: "Pie bavarde",
    category: "oiseaux",
    location: "Parc du Héron • Nov. 2026",
    exif: "240 mm • f/5.3 • 1/800s • ISO 400"
  },
  {
    file: "20261124-Lune.webp",
    title: "Lune",
    category: "ciel",
    location: "Nov. 2026",
    exif: "300 mm • f/8 • 1/250s • ISO 200"
  }
];

const galleryEl = document.getElementById("gallery");
const filterBtns = document.querySelectorAll(".filter-btn");
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbTitle = document.getElementById("lb-title");
const lbMeta = document.getElementById("lb-meta");
const lbExif = document.getElementById("lb-exif");

let currentList = [...photos];
let currentIndex = 0;

// Génération de la grille
function renderGallery(filter = "all") {
  currentList = filter === "all"
    ? photos
    : photos.filter(p => p.category === filter);

  galleryEl.innerHTML = currentList.map((photo, index) => `
    <article class="photo-card" data-index="${index}">
      <img src="images/${photo.file}" alt="${photo.title}" loading="lazy">
      <div class="card-overlay">
        <span class="card-title">${photo.title}</span>
        <span class="card-meta">${photo.location}</span>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".photo-card").forEach(card => {
    card.addEventListener("click", () => {
      openLightbox(Number(card.dataset.index));
    });
  });
}

// Gestion des filtres
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderGallery(btn.dataset.filter);
  });
});

// Ouverture et navigation Lightbox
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
  lbImg.src = `images/${photo.file}`;
  lbImg.alt = photo.title;
  lbTitle.textContent = photo.title;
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

document.querySelector(".lb-close").addEventListener("click", closeLightbox);
document.querySelector(".lb-prev").addEventListener("click", showPrev);
document.querySelector(".lb-next").addEventListener("click", showNext);

lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showPrev();
  if (e.key === "ArrowRight") showNext();
});

// Initialisation
renderGallery();
