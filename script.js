/* =========================================================
   OUR SKY — app.js
   Talks to a PHP+MySQL API (see /api) when available.
   Falls back to localStorage demo data when it isn't
   (e.g. when this file is opened directly in a browser),
   so the site is fully explorable out of the box.
   ========================================================= */

const API_BASE = "api"; // set to "" or a full URL if your API lives elsewhere
let USE_API = true;     // flips to false automatically if the API can't be reached

const LS_KEY = "our-sky-data-v1";

// Edit these with your real email addresses so the "Get in touch" form
// opens a real, pre-addressed email in each person's mail app.
const CONTACT_EMAILS = {
  me: "me@example.com",     // TODO: replace with your email
  love: "love@example.com"  // TODO: replace with your partner's email
};

const demoData = () => ({
  albums: [
    {
      id: "a1",
      title: "The Beginning",
      description: "Where it all started — the messages, the nerves, the first hello.",
      cover_image: "",
      created_at: "2023-02-14",
      images: []
    },
    {
      id: "a2",
      title: "First Trip Together",
      description: "Three days, one map, and way too many photos of the sky.",
      cover_image: "",
      created_at: "2023-08-02",
      images: []
    }
  ],
  memories: [
    {
      id: "m1",
      title: "The first 'I love you'",
      note: "Said quietly, almost by accident, and meant completely.",
      memory_date: "2023-03-01",
      album_id: "a1",
      image_url: ""
    },
    {
      id: "m2",
      title: "Getting caught in the rain",
      note: "We didn't run for cover. We just stood there laughing.",
      memory_date: "2023-08-03",
      album_id: "a2",
      image_url: ""
    }
  ]
});

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  const seeded = demoData();
  saveLocal(seeded);
  return seeded;
}
function saveLocal(data) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
}

let state = { albums: [], memories: [] };

/* ---------- API helpers ---------- */
async function apiGet(path) {
  const res = await fetch(`${API_BASE}/${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${path} failed`);
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`POST ${path} failed`);
  return res.json();
}

/**
 * Uploads a photo picked from the user's device.
 * Tries the PHP endpoint at api/upload.php first (real file saved on the
 * server, path returned). If that isn't reachable — e.g. this page was
 * opened directly without a PHP server — the photo is embedded as a data
 * URL and kept in this browser's local storage instead. Either way, the
 * caller just gets back a usable "url" string; nothing else changes.
 */
async function uploadPhoto(file) {
  if (!file) return "";
  if (USE_API) {
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await fetch(`${API_BASE}/upload.php`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("upload failed");
      const data = await res.json();
      if (!data.url) throw new Error("upload response missing url");
      return data.url;
    } catch (e) {
      console.warn("Our Sky: upload API not reachable, storing this photo locally instead.", e);
      USE_API = false;
    }
  }
  return fileToDataURL(file);
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function loadData() {
  if (USE_API) {
    try {
      const [albums, memories] = await Promise.all([
        apiGet("albums.php"),
        apiGet("memories.php")
      ]);
      state.albums = albums;
      state.memories = memories;
      return;
    } catch (e) {
      console.warn("Our Sky: API not reachable, using local demo data instead.", e);
      USE_API = false;
    }
  }
  state = loadLocal();
}

async function createAlbum(album) {
  if (USE_API) {
    try { return await apiPost("albums.php", album); }
    catch (e) { USE_API = false; }
  }
  const newAlbum = { id: "a" + Date.now(), images: [], created_at: new Date().toISOString().slice(0,10), ...album };
  state.albums.unshift(newAlbum);
  saveLocal(state);
  return newAlbum;
}

async function addImageToAlbum(albumId, image) {
  if (USE_API) {
    try { return await apiPost("albums.php", { action: "add_image", album_id: albumId, ...image }); }
    catch (e) { USE_API = false; }
  }
  const album = state.albums.find(a => String(a.id) === String(albumId));
  if (album) {
    album.images = album.images || [];
    album.images.push({ id: "i" + Date.now(), ...image });
    if (!album.cover_image) album.cover_image = image.url;
    saveLocal(state);
  }
  return album;
}

async function createMemory(memory) {
  if (USE_API) {
    try { return await apiPost("memories.php", memory); }
    catch (e) { USE_API = false; }
  }
  const newMemory = { id: "m" + Date.now(), ...memory };
  state.memories.unshift(newMemory);
  saveLocal(state);
  return newMemory;
}

/* ---------- Rendering ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function fmtDate(d) {
  if (!d) return "";
  const date = new Date(d + (d.length === 10 ? "T00:00:00" : ""));
  if (isNaN(date)) return d;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function totalPhotoCount() {
  return state.albums.reduce((sum, a) => sum + ((a.images && a.images.length) || 0), 0);
}

function renderStats() {
  $("#statAlbums").textContent = state.albums.length;
  $("#statPhotos").textContent = totalPhotoCount();
  $("#statMemories").textContent = state.memories.length;

  const dates = [
    ...state.albums.map(a => a.created_at),
    ...state.memories.map(m => m.memory_date)
  ].filter(Boolean).sort();
  if (dates.length) $("#startDate").textContent = fmtDate(dates[0]);
}

function renderAlbums() {
  const grid = $("#albumsGrid");
  if (!state.albums.length) {
    grid.innerHTML = `<div class="albums-empty">No albums yet — start with the "New album" button above.</div>`;
    return;
  }
  grid.innerHTML = state.albums.map((a, i) => {
    const count = (a.images && a.images.length) || 0;
    const tilt = (i % 2 === 0 ? -1 : 1) * (1 + (i % 3));
    return `
      <article class="album-card" style="--tilt:${tilt}deg" data-album-id="${a.id}" tabindex="0" role="button" aria-label="Open album ${escapeHtml(a.title)}">
        ${a.cover_image
          ? `<img class="album-card__cover" src="${escapeHtml(a.cover_image)}" alt="${escapeHtml(a.title)}" loading="lazy">`
          : `<div class="album-card__cover album-card__empty">☁</div>`}
        <div class="album-card__body">
          <h3 class="album-card__title">${escapeHtml(a.title)}</h3>
          <p class="album-card__meta">${count} photo${count === 1 ? "" : "s"} · ${fmtDate(a.created_at)}</p>
        </div>
      </article>`;
  }).join("");

  $$(".album-card", grid).forEach(card => {
    card.addEventListener("click", () => openAlbumModal(card.dataset.albumId));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openAlbumModal(card.dataset.albumId); }
    });
  });
  observeReveal($$(".album-card", grid));
}

function renderAlbumOptions() {
  const options = `<option value="">No album</option>` +
    state.albums.map(a => `<option value="${a.id}">${escapeHtml(a.title)}</option>`).join("");
  $("#mAlbum").innerHTML = options;
  $("#qmAlbum").innerHTML = options;
}

function renderTimeline() {
  const list = $("#timelineList");
  if (!state.memories.length) {
    list.innerHTML = `<li class="timeline-empty">No memories saved yet — add your first one below.</li>`;
    return;
  }
  const sorted = [...state.memories].sort((a, b) => (a.memory_date || "").localeCompare(b.memory_date || ""));
  list.innerHTML = sorted.map(m => {
    const album = state.albums.find(a => String(a.id) === String(m.album_id));
    return `
      <li class="timeline-item">
        <p class="timeline-item__date">${fmtDate(m.memory_date)}</p>
        <button type="button" class="timeline-item__card" data-memory-id="${m.id}" aria-haspopup="dialog">
          ${m.image_url ? `<img class="timeline-item__img" src="${escapeHtml(m.image_url)}" alt="${escapeHtml(m.title)}" loading="lazy">` : ""}
          <div class="timeline-item__text">
            <p class="timeline-item__title">${escapeHtml(m.title)}</p>
            <p class="timeline-item__note">${escapeHtml(m.note || "")}</p>
            ${album ? `<span class="timeline-item__album" data-album-id="${album.id}">${escapeHtml(album.title)}</span>` : ""}
          </div>
        </button>
      </li>`;
  }).join("");

  $$(".timeline-item__card", list).forEach(card => {
    card.addEventListener("click", () => openMemoryModal(card.dataset.memoryId));
  });
  // Album badges open the album directly, without also triggering the memory modal
  $$(".timeline-item__album", list).forEach(badge => {
    badge.addEventListener("click", (e) => {
      e.stopPropagation();
      closeModal($("#memoryModal"));
      openAlbumModal(badge.dataset.albumId);
    });
  });
  observeReveal($$(".timeline-item", list));
}

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function renderAll() {
  renderStats();
  renderAlbums();
  renderAlbumOptions();
  renderTimeline();
}

/* ---------- Reveal on scroll ---------- */
function observeReveal(els) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  els.forEach(el => io.observe(el));
}

/* ---------- Modals ---------- */
function openModal(modal) { modal.classList.add("is-open"); modal.setAttribute("aria-hidden", "false"); }
function closeModal(modal) { modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true"); }

$$(".modal").forEach(modal => {
  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeModal(modal);
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { $$(".modal.is-open").forEach(closeModal); closeLightbox(); }
});

let activeAlbumId = null;
function openAlbumModal(albumId) {
  activeAlbumId = albumId;
  const album = state.albums.find(a => String(a.id) === String(albumId));
  if (!album) return;
  $("#albumModalTitle").textContent = album.title;
  $("#albumModalDesc").textContent = album.description || "";
  const count = (album.images && album.images.length) || 0;
  $("#albumModalMeta").textContent = `${count} photo${count === 1 ? "" : "s"} · ${fmtDate(album.created_at)}`;

  const imagesWrap = $("#albumModalImages");
  if (!count) {
    imagesWrap.innerHTML = `<p class="album-images-empty">No photos yet — add the first one below.</p>`;
  } else {
    imagesWrap.innerHTML = album.images.map((img, idx) =>
      `<img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.caption || album.title)}" data-idx="${idx}" loading="lazy">`
    ).join("");
    $$("#albumModalImages img").forEach(img => {
      img.addEventListener("click", () => openLightbox(album.images, Number(img.dataset.idx)));
    });
  }
  openModal($("#albumModal"));
}

$("#newAlbumBtn").addEventListener("click", () => openModal($("#newAlbumModal")));

$("#newAlbumForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const coverFile = $("#aCover").files[0];
  const album = {
    title: $("#aTitle").value.trim(),
    description: $("#aDesc").value.trim(),
    cover_image: coverFile ? await uploadPhoto(coverFile) : ""
  };
  if (!album.title) return;
  await createAlbum(album);
  await loadData();
  renderAll();
  e.target.reset();
  $("#aCoverName").textContent = "No file chosen";
  closeModal($("#newAlbumModal"));
  showToast("Album created ☁");
});

$("#addImageForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = $("#addImagePhoto").files[0];
  const caption = $("#addImageCaption").value.trim();
  if (!file || !activeAlbumId) return;
  const url = await uploadPhoto(file);
  await addImageToAlbum(activeAlbumId, { url, caption });
  await loadData();
  renderAlbums();
  openAlbumModal(activeAlbumId);
  e.target.reset();
  $("#addImagePhotoName").textContent = "No file chosen";
  showToast("Photo added 💙");
});

function openMemoryModal(memoryId) {
  const memory = state.memories.find(m => String(m.id) === String(memoryId));
  if (!memory) return;
  const album = state.albums.find(a => String(a.id) === String(memory.album_id));

  $("#memoryModalDate").textContent = fmtDate(memory.memory_date);
  $("#memoryModalTitle").textContent = memory.title;
  $("#memoryModalNote").textContent = memory.note || "";

  const img = $("#memoryModalImg");
  if (memory.image_url) {
    img.src = memory.image_url;
    img.alt = memory.title;
    img.hidden = false;
    img.onclick = () => openLightbox([{ url: memory.image_url, caption: memory.title }], 0);
  } else {
    img.hidden = true;
    img.removeAttribute("src");
  }

  const albumBtn = $("#memoryModalAlbum");
  if (album) {
    albumBtn.textContent = album.title;
    albumBtn.hidden = false;
    albumBtn.onclick = () => { closeModal($("#memoryModal")); openAlbumModal(album.id); };
  } else {
    albumBtn.hidden = true;
  }

  openModal($("#memoryModal"));
}

$("#newMemoryBtn").addEventListener("click", () => openModal($("#newMemoryModal")));

$("#newMemoryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = $("#qmImage").files[0];
  const memory = {
    title: $("#qmTitle").value.trim(),
    memory_date: $("#qmDate").value,
    album_id: $("#qmAlbum").value || null,
    image_url: file ? await uploadPhoto(file) : "",
    note: $("#qmNote").value.trim()
  };
  if (!memory.title || !memory.memory_date || !memory.note) return;
  await createMemory(memory);
  await loadData();
  renderAll();
  e.target.reset();
  $("#qmImageName").textContent = "No file chosen";
  closeModal($("#newMemoryModal"));
  showToast("Memory saved ☁");
});

/* ---------- Lightbox ---------- */
let lightboxImages = [];
let lightboxIndex = 0;
function openLightbox(images, idx) {
  lightboxImages = images;
  lightboxIndex = idx;
  renderLightbox();
  const lb = $("#lightbox");
  lb.classList.add("is-open");
  lb.setAttribute("aria-hidden", "false");
}
function renderLightbox() {
  const img = lightboxImages[lightboxIndex];
  if (!img) return;
  $("#lightboxImg").src = img.url;
  $("#lightboxImg").alt = img.caption || "";
  $("#lightboxCaption").textContent = img.caption || "";
}
function closeLightbox() {
  const lb = $("#lightbox");
  lb.classList.remove("is-open");
  lb.setAttribute("aria-hidden", "true");
}
$("#lightbox").addEventListener("click", (e) => {
  if (e.target.closest("[data-close]") || e.target.id === "lightbox") closeLightbox();
});
$("#lbPrev").addEventListener("click", () => {
  lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
  renderLightbox();
});
$("#lbNext").addEventListener("click", () => {
  lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
  renderLightbox();
});

/* ---------- Memory form ---------- */
$("#memoryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = $("#formStatus");
  const file = $("#mImage").files[0];
  if (!$("#mTitle").value.trim() || !$("#mDate").value || !$("#mNote").value.trim()) return;

  status.textContent = file ? "Uploading photo…" : "Saving…";
  const memory = {
    title: $("#mTitle").value.trim(),
    memory_date: $("#mDate").value,
    album_id: $("#mAlbum").value || null,
    image_url: file ? await uploadPhoto(file) : "",
    note: $("#mNote").value.trim()
  };

  status.textContent = "Saving…";
  await createMemory(memory);
  await loadData();
  renderAll();
  e.target.reset();
  $("#mImageName").textContent = "No file chosen";
  status.textContent = "Saved. Thank you for keeping this one. 💙";
  showToast("Memory saved ☁");
  setTimeout(() => { status.textContent = ""; }, 4000);
});

/* ---------- Toast ---------- */
let toastTimer;
function showToast(msg) {
  const toast = $("#toast");
  toast.textContent = msg;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

/* ---------- File input filename display ---------- */
$$(".file-field").forEach(field => {
  const input = field.querySelector('input[type="file"]');
  const nameEl = field.querySelector(".file-field__name");
  if (!input || !nameEl) return;
  input.addEventListener("change", () => {
    nameEl.textContent = input.files[0] ? input.files[0].name : "No file chosen";
  });
});

/* ---------- Home / About (editable bios + photos, saved on this device) ---------- */
const ABOUT_LS_KEY = "our-sky-about-v1";

function loadAbout() {
  try {
    const raw = localStorage.getItem(ABOUT_LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return {};
}
function saveAbout(data) {
  try { localStorage.setItem(ABOUT_LS_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
}

function renderAbout() {
  const about = loadAbout();
  $$("[data-store]").forEach(el => {
    const key = el.dataset.store;
    if (about[key]) el.textContent = about[key];
  });
  [1, 2].forEach(n => {
    const url = about[`aboutPhoto${n}`];
    const img = $(`#aboutPhoto${n}`);
    const empty = $(`#aboutPhoto${n}Empty`);
    if (url) { img.src = url; img.hidden = false; empty.hidden = true; }
    else { img.hidden = true; empty.hidden = false; }
  });
}

$$("[data-store]").forEach(el => {
  el.addEventListener("blur", () => {
    const about = loadAbout();
    about[el.dataset.store] = el.textContent.trim();
    saveAbout(about);
  });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && el.tagName === "H3") { e.preventDefault(); el.blur(); }
  });
});

[1, 2].forEach(n => {
  const input = $(`#aboutPhotoInput${n}`);
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    const url = await uploadPhoto(file);
    const about = loadAbout();
    about[`aboutPhoto${n}`] = url;
    saveAbout(about);
    renderAbout();
    showToast("Photo updated ☁");
  });
});

/* ---------- Get in touch ---------- */
$("#contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const from = $("#cFrom").value; // "me" or "love"
  const to = from === "me" ? CONTACT_EMAILS.love : CONTACT_EMAILS.me;
  const subject = $("#cSubject").value.trim() || "A message, just for you";
  const message = $("#cMessage").value.trim();
  const status = $("#contactStatus");

  if (!message) return;

  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  window.location.href = mailto;

  status.textContent = "Opening your mail app…";
  showToast("Opening your mail app ✉️");
  e.target.reset();
  setTimeout(() => { status.textContent = ""; }, 4000);
});

/* ---------- Hero stats ---------- */
$$(".hero__stat").forEach(stat => {
  stat.addEventListener("click", () => {
    const target = $(stat.dataset.scrollTo);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

/* ---------- Nav ---------- */
const navToggle = $("#navToggle");
const navLinks = $(".nav__links");
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
});
$$(".nav__links a").forEach(a => a.addEventListener("click", () => {
  navLinks.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
}));

/* ---------- Cloud parallax ---------- */
let ticking = false;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion) {
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      $$(".cloud").forEach(cloud => {
        const depth = Number(cloud.dataset.depth) || 0.1;
        cloud.style.transform = `translateY(${y * depth}px)`;
      });
      ticking = false;
    });
  }, { passive: true });
}

/* ---------- Init ---------- */
$("#footerYear").textContent = new Date().getFullYear();

(async function init() {
  await loadData();
  renderAll();
  renderAbout();
})();