"use strict";

const papers = [...(window.PUBLICATIONS || [])].sort((a, b) => (b.year || 0) - (a.year || 0));
const catalog = document.getElementById("catalog");
const collaborations = document.getElementById("collaborative-publications");
const collaborativeCatalog = document.getElementById("collaborative-catalog");
const collaborationCount = document.getElementById("collaboration-count");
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

function mechanismAnimation(paper) {
  if (paper.animation === "mechano-ionic") return window.MechanoIonicAnimation;
  return window.MechanismAnimations?.[paper.animation];
}

function figure(paper, className) {
  const node = element("figure", className);
  const animation = mechanismAnimation(paper);
  if (animation) {
    const button = element("button", "mi-thumb");
    button.type = "button";
    button.setAttribute("aria-label", `Enlarge the mechanism animation for ${paper.title}`);
    animation.mount(button);
    button.addEventListener("click", () => openAnimation(paper));
    node.classList.add("mi");
    node.append(button);
    return node;
  }
  const img = element("img");
  img.src = paper.image;
  img.alt = paper.imageAlt || `${paper.imageKind} for ${paper.title}`;
  img.loading = "lazy";
  node.append(img);
  return node;
}

function authors(paper, showRoles = true) {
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
    if (showRoles && (paper.equal || paper.corresponding)) {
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

function isLeadAuthor(paper) {
  const firstAuthor = paper.authors?.split(",", 1)[0]?.trim();
  return paper.equal || paper.corresponding || /^(?:Biao|B\.?)\s+Ma$/i.test(firstAuthor || "");
}

function renderArchive() {
  const terms = normalize(search.value).split(" ").filter(Boolean);
  const matches = papers.filter(paper => {
    const text = normalize([paper.title, paper.authors, paper.venue, paper.doi, "Biao Ma"].join(" "));
    return (!year.value || String(paper.year) === year.value) && terms.every(term => text.includes(term));
  });
  const lead = [];
  const collaborative = [];
  for (const paper of matches) {
    (isLeadAuthor(paper) ? lead : collaborative).push(paper);
  }
  collaborativeCatalog.replaceChildren(...collaborative.map(archiveRow));
  collaborationCount.textContent = `(${collaborative.length})`;
  collaborations.hidden = !collaborative.length;
  collaborations.open = Boolean(collaborative.length && (terms.length || year.value));
  results.textContent = `${matches.length} publication${matches.length === 1 ? "" : "s"}`;
  if (!matches.length) {
    catalog.replaceChildren(element("p", "", papers.length ? "No results. Try a different search or year." : "Publication records are unavailable."));
    return;
  }
  catalog.replaceChildren(...lead.map(archiveRow));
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

let bigAnimation = null;
function openAnimation(paper) {
  if (typeof mediaDialog.showModal !== "function") return;
  const preview = mediaDialog.querySelector("img");
  const stage = mediaDialog.querySelector(".mi-big");
  const caption = mediaDialog.querySelector("figcaption");
  preview.hidden = true;
  stage.hidden = false;
  mediaDialog.classList.add("mi");
  caption.hidden = false;
  caption.classList.add("mi-caption");
  if (!bigAnimation) {
    bigAnimation = mechanismAnimation(paper).mount(stage, { big: true, onCaption: text => {
      caption.style.opacity = 0;
      clearTimeout(caption.miTimer);
      caption.miTimer = setTimeout(() => { caption.textContent = text; caption.style.opacity = 1; }, 280);
    } });
  }
  bigAnimation.restart();
  mediaDialog.setAttribute("aria-label", `Mechanism animation for ${paper.title}`);
  mediaDialog.showModal();
}
mediaDialog.addEventListener("close", () => {
  const preview = mediaDialog.querySelector("img");
  const caption = mediaDialog.querySelector("figcaption");
  preview.hidden = false;
  mediaDialog.querySelector(".mi-big").hidden = true;
  mediaDialog.classList.remove("mi");
  caption.classList.remove("mi-caption");
  caption.style.opacity = "";
  clearTimeout(caption.miTimer);
  mediaDialog.setAttribute("aria-label", "Image preview");
  if (bigAnimation) { bigAnimation.stop(); bigAnimation = null; mediaDialog.querySelector(".mi-big").replaceChildren(); }
});

search.addEventListener("input", renderArchive);
year.addEventListener("change", renderArchive);
document.querySelector(".filters").addEventListener("submit", event => event.preventDefault());
renderArchive();

function initLiquidMetalHero() {
  const container = document.getElementById("lmbg");
  const renderer = window.LiquidMetalBG;
  if (!container || !renderer) return;

  const mount = () => {
    try {
      renderer.mount(container, { maxPixelRatio: 1.5 });
    } catch {
      container.replaceChildren();
    }
  };

  if (window.THREE?.REVISION === "128") {
    mount();
  } else {
    const library = document.createElement("script");
    library.src = "assets/js/three-r128.min.js";
    library.addEventListener("load", mount, { once: true });
    document.head.append(library);
  }
}

initLiquidMetalHero();

async function loadGalleryVideo(video) {
  const [path, start] = video.dataset.splitVideo.split("#");
  const fragment = start ? `#${start}` : "";
  let source = path;

  if (location.protocol !== "file:") {
    try {
      const parts = await Promise.all([1, 2].map(async number => {
        const response = await fetch(`${path}.part${number}`);
        if (!response.ok) throw new Error(`Video part ${number} is unavailable`);
        return response.arrayBuffer();
      }));
      source = URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
    } catch {
      // Local previews and other hosts may serve a single MP4 instead.
    }
  }

  video.src = source + fragment;
  video.play().catch(() => {});
}

document.querySelectorAll("[data-split-video]").forEach(loadGalleryVideo);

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
