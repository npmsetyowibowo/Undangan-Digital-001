/* Applies content edited in dashboard.html (Firestore: settings/site, images/*, gallery/*) onto index.html. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import { getFirestore, doc, getDoc, getDocs, collection, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
let ready;
window.__siteReady = new Promise((r) => (ready = r));
const c = window.FIREBASE_CONFIG;
const set = (el, v) => { const t = [...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.nodeValue.trim()); t ? (t.nodeValue = t.nodeValue.match(/^\s*/)[0] + v) : (el.textContent = v); };
if (c && c.projectId) try {
  const app = initializeApp(c);
  if (window.FIREBASE_APPCHECK_KEY) try { initializeAppCheck(app, { provider: new ReCaptchaV3Provider(window.FIREBASE_APPCHECK_KEY), isTokenAutoRefreshEnabled: true }); } catch {}
  const db = getFirestore(app);
  const [s, imgs, gal] = await Promise.all([getDoc(doc(db, "settings", "site")), getDocs(collection(db, "images")), getDocs(query(collection(db, "gallery"), orderBy("order")))]);
  const d = s.exists() ? s.data() : {};
  document.querySelectorAll("[data-s]").forEach((el) => { const v = d[el.dataset.s]; if (v) set(el, v); });
  if (d.mapUrl) document.querySelectorAll("[data-s-href]").forEach((a) => (a.href = d.mapUrl));
  if (d.bankNumber) document.querySelector("#collapseTf [data-copy]")?.setAttribute("data-copy", d.bankNumber);
  if (d.dataTime) document.body.setAttribute("data-time", d.dataTime);
  if (d.music) document.body.setAttribute("data-audio", d.music);
  const gc = [...document.querySelectorAll("#collapseGift [data-copy]")];
  if (d.giftPhone && gc[0]) gc[0].setAttribute("data-copy", d.giftPhone);
  if (d.giftAddress && gc[1]) gc[1].setAttribute("data-copy", d.giftAddress);
  if (d.footerCopy) { const f = document.getElementById("footer-copy"); f.textContent = d.footerCopy; f.hidden = false; }
  if (/^https?:\/\//.test(d.footerLink || "")) { const n = document.querySelector("[data-s=footerName]"), a = document.createElement("a"); a.href = d.footerLink; a.target = "_blank"; a.rel = "noopener"; a.textContent = n.textContent; n.replaceWith(a); }
  if (d.hideFooterLinks) document.getElementById("footer-links")?.remove();
  const box = document.getElementById("story-list");
  if (box && Array.isArray(d.stories) && d.stories.length) box.replaceChildren(...d.stories.map((x, i) => {
    const r = document.createElement("div"); r.className = "row";
    r.innerHTML = `<div class="col-auto position-relative"><p class="position-relative d-flex justify-content-center align-items-center bg-theme-auto border border-secondary border-2 opacity-100 rounded-circle m-0 p-0 z-1" style="width: 2rem; height: 2rem;">${i + 1}</p><hr class="position-absolute top-0 start-50 translate-middle-x border border-secondary h-100 z-0 opacity-100 m-0 rounded-4 shadow-none"></div><div class="col mt-1 mb-3 ps-0"><p class="fw-bold mb-2"></p><p class="small mb-0"></p></div>`;
    const [t, b] = r.querySelectorAll(".col p"); t.textContent = x.title || ""; b.textContent = x.text || ""; return r;
  }));
  if (d.title) document.title = "Undangan Pernikahan " + d.title;
  const file = { bg: "bg.webp", groom: "cowo.webp", bride: "cewe.webp", qris: "donate.png" };
  imgs.forEach((x) => file[x.id] && document.querySelectorAll(`img[data-src$="${file[x.id]}"]`).forEach((el) => {
    const v = x.data().data; el.removeAttribute("data-src"); el.src = v;
    new MutationObserver(() => { if (el.src !== v) el.src = v; }).observe(el, { attributes: true, attributeFilter: ["src"] });
  }));
  const car = document.getElementById("carousel-image-one");
  if (gal.size && car) {
    const u = gal.docs.slice(0, 2).map((x) => String(x.data().src).replace(/"/g, "%22"));
    car.querySelector(".carousel-inner").innerHTML = u.map((v, i) => `<div class="carousel-item${i ? "" : " active"}"><img src="${v}" alt="image ${i + 1}" class="d-block img-fluid cursor-pointer" onclick="undangan.guest.modal(this)"></div>`).join("");
    car.querySelector(".carousel-indicators").innerHTML = u.map((_, i) => `<button type="button" data-bs-target="#carousel-image-one" data-bs-slide-to="${i}"${i ? "" : ' class="active" aria-current="true"'} aria-label="Slide ${i + 1}"></button>`).join("");
  }
} catch (e) { console.warn("site-settings:", e); }
ready();
