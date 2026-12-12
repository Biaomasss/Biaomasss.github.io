"use strict";

const papers = window.PUBLICATIONS || [];
const catalog = document.getElementById("catalog");
const results = document.getElementById("results");
const search = document.getElementById("search");
const year = document.getElementById("year");

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function link(paper) {
  const node = element("a", "", paper.title);
  node.href = paper.url;
  return node;
}

function figure(paper, className) {
  const node = element("figure", className);
  const img = element("img");
  img.src = paper.image;
  img.alt = paper.imageAlt || `${paper.imageKind} for ${paper.title}`;
  img.loading = "lazy";
  node.append(img);
  return node;
}

function authors(paper) {
  const line = element("p", "authors");
  if (!paper.authors) {
    line.textContent = "Author list available at the publisher";
    return line;
  }
  const names = paper.authors.split(/\b(Biao Ma|B\.?\s+Ma)\b/i);
  names.forEach((name, i) => {
    if (i % 2 === 0) {
      line.append(document.createTextNode(name));
      return;
    }
    const fullName = element("strong", "", "Biao Ma");
    line.append(fullName);
    if (paper.equal || paper.corresponding) {
      const marker = element("sup", "", `${paper.equal ? "†" : ""}${paper.corresponding ? "*" : ""}`);
      const roles = [paper.equal && "Co-first author", paper.corresponding && "Corresponding author"].filter(Boolean);
      marker.setAttribute("aria-label", roles.join(", "));
      marker.title = roles.join(" · ");
      line.append(marker);
    }
  });
  return line;
}

function archiveRow(paper) {
  const row = element("article", "publication");
  const title = element("h4");
  title.append(link(paper));
  const text = element("div");
  const venue = [paper.venue || paper.journal, paper.year].filter(Boolean).join(" · ");
  text.append(title, authors(paper), element("p", "venue", venue));
  const summary = window.PAPER_SUMMARIES?.[paper.doi?.toLowerCase()] || paper.highlight;
  if (summary) text.append(element("p", "paper-summary", summary));
  row.append(paper.image ? figure(paper, "publication-media") : element("span", "year-only", String(paper.year || "")), text);
  return row;
}

function normalize(s) {
  return s.toLowerCase().normalize("NFKD").replace(/\p{Mark}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function renderArchive() {
  const terms = normalize(search.value).split(" ").filter(Boolean);
  const matches = papers.filter(paper => {
    const text = normalize([paper.title, paper.authors, paper.venue, paper.doi, "Biao Ma"].join(" "));
    return (!year.value || String(paper.year) === year.value) && terms.every(term => text.includes(term));
  });
  results.textContent = `${matches.length} publication${matches.length === 1 ? "" : "s"}`;
  if (!matches.length) {
    catalog.replaceChildren(element("p", "", papers.length ? "No results. Try a different search or year." : "Publication records are unavailable."));
    return;
  }
  catalog.replaceChildren(...matches.map(archiveRow));
}

for (const value of [...new Set(papers.map(paper => paper.year).filter(Boolean))].sort((a, b) => b - a)) {
  const option = element("option", "", String(value));
  option.value = String(value);
  year.append(option);
}
const papersByLink = new Map(papers.map(paper => [paper.url.toLowerCase(), paper]));
for (const item of document.querySelectorAll(".research-papers li")) {
  const paper = papersByLink.get(item.querySelector("a").href.toLowerCase());
  if (!paper) continue;
  if (paper.image) item.prepend(figure(paper, "publication-media"));
  item.append(authors(paper));
}
const mediaDialog = document.getElementById("media-dialog");
if (typeof mediaDialog.showModal === "function") {
  const preview = mediaDialog.querySelector("img");
  const caption = mediaDialog.querySelector("figcaption");
  for (const cover of document.querySelectorAll("[data-cover]")) {
    cover.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      preview.src = cover.href;
      preview.alt = cover.querySelector("img").alt;
      caption.textContent = cover.dataset.caption || "";
      caption.hidden = !caption.textContent;
      mediaDialog.showModal();
    });
  }
}

search.addEventListener("input", renderArchive);
year.addEventListener("change", renderArchive);
document.querySelector(".filters").addEventListener("submit", event => event.preventDefault());
renderArchive();

function initResearchOrbit() {
  const scene = document.querySelector(".orbital-scene");
  if (!scene) return;

  const objects = [...scene.querySelectorAll(".orbit-object")];
  const track = scene.querySelector(".orbit-rear");
  const toggle = document.querySelector(".orbit-toggle");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const tilt = parseFloat(getComputedStyle(scene).getPropertyValue("--orbit-tilt")) * Math.PI / 180;
  const cosTilt = Math.cos(tilt);
  const sinTilt = Math.sin(tilt);
  const lapMs = 86000;
  let centerX, centerY, radiusX, radiusY;
  let phase = .053;
  let previousTime = 0;
  let frameId = 0;
  let isVisible = true;
  let paused = false;

  function placeObjects() {
    objects.forEach((object, index) => {
      const angle = (phase + index / objects.length) * 2 * Math.PI;
      const depth = Math.sin(angle);
      const along = radiusX * Math.cos(angle);
      const across = radiusY * depth;
      const x = centerX + along * cosTilt - across * sinTilt;
      const y = centerY + along * sinTilt + across * cosTilt;

      object.toggleAttribute("data-front", depth >= 0);
      object.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${1 + .14 * depth})`;
      object.style.opacity = .73 + .13 * depth;
    });
  }

  function measureTrack() {
    centerX = scene.clientWidth / 2;
    centerY = scene.clientHeight / 2;
    radiusX = track.offsetWidth / 2;
    radiusY = track.offsetHeight / 2;
    placeObjects();
  }

  function animate(time) {
    if (previousTime) phase = (phase + Math.min(time - previousTime, 100) / lapMs) % 1;
    previousTime = time;
    placeObjects();
    frameId = requestAnimationFrame(animate);
  }

  function syncMotion() {
    toggle.hidden = reducedMotion.matches;
    toggle.textContent = paused ? "Resume motion" : "Pause motion";
    const moving = isVisible && !paused && !reducedMotion.matches;
    scene.toggleAttribute("data-moving", moving);
    if (moving) {
      if (!frameId) frameId = requestAnimationFrame(animate);
    } else if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previousTime = 0;
    }
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    syncMotion();
  });
  reducedMotion.addEventListener("change", syncMotion);
  new ResizeObserver(measureTrack).observe(scene);
  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    syncMotion();
  }).observe(scene);
  measureTrack();
  scene.dataset.ready = "";
  syncMotion();
}

initResearchOrbit();

const matterMovie = document.getElementById("matter-movie");
const matterClipCount = 4;
let matterClipNumber = 1;

matterMovie?.addEventListener("ended", () => {
  matterClipNumber = matterClipNumber % matterClipCount + 1;
  const asset = `assets/si/matter-dna-storage-s${matterClipNumber}`;
  matterMovie.poster = `${asset}.jpg`;
  matterMovie.src = `${asset}.mp4`;
  matterMovie.play().catch(() => {});
});
