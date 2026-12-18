/* Applies content edited in dashboard.html (Firestore: settings/site, images/*, gallery/*) onto index.html.
   The last good copy is cached in localStorage, so the page keeps YOUR content even when Firestore is slow/unreachable. */
let ready;
window.__siteReady = new Promise((r) => (ready = r));
const CK = "site_cache_v2";
const set = (el, v) => { const t = [...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.nodeValue.trim()); t ? (t.nodeValue = t.nodeValue.match(/^\s*/)[0] + v) : (el.textContent = v); };
const FILES = { bg: "bg.webp", groom: "cowo.webp", bride: "cewe.webp", qris: "donate.png" };

const apply = (d, imgs, gal) => {
  document.querySelectorAll("[data-s]").forEach((el) => { const v = d[el.dataset.s]; if (v) set(el, v); });
  if (d.mapUrl) document.querySelectorAll("[data-s-href]").forEach((a) => (a.href = d.mapUrl));
  if (d.bankNumber) document.querySelector("#collapseTf [data-copy]")?.setAttribute("data-copy", d.bankNumber);
  if (d.dataTime) document.body.setAttribute("data-time", d.dataTime);
  // Music is cached by URL (force-cache) -> a version suffix makes browsers fetch a replaced file.
  document.body.dataset.audioBase ||= document.body.getAttribute("data-audio");
  const base = d.music || document.body.dataset.audioBase;
  if (d.music || d.musicVer) document.body.setAttribute("data-audio", base + (d.musicVer ? (base.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(d.musicVer) : ""));
  const gc = [...document.querySelectorAll("#collapseGift [data-copy]")];
  if (d.giftPhone && gc[0]) gc[0].setAttribute("data-copy", d.giftPhone);
  if (d.giftAddress && gc[1]) gc[1].setAttribute("data-copy", d.giftAddress);
  if (d.footerCopy) { const f = document.getElementById("footer-copy"); if (f) { f.textContent = d.footerCopy; f.hidden = false; } }
  const n = document.querySelector("[data-s=footerName]");
  if (n && /^https?:\/\//.test(d.footerLink || "")) {
    let a = n; if (n.tagName !== "A") { a = document.createElement("a"); a.dataset.s = "footerName"; a.textContent = n.textContent; n.replaceWith(a); }
    a.href = d.footerLink; a.target = "_blank"; a.rel = "noopener";
  }
  if (d.hideFooterLinks) document.getElementById("footer-links")?.remove();
  if (d.title) document.title = "The Wedding " + d.title;
  Object.entries(imgs || {}).forEach(([k, v]) => FILES[k] && document.querySelectorAll(`img[data-src$="${FILES[k]}"],img[data-k="${k}"]`).forEach((el) => {
    el.dataset.k = k; el.removeAttribute("data-src"); el._v = v; el.src = v;
    if (!el._mo) { el._mo = new MutationObserver(() => { if (el.src !== el._v) el.src = el._v; }); el._mo.observe(el, { attributes: true, attributeFilter: ["src"] }); }
  }));
  const car = document.getElementById("carousel-image-one");
  if (gal && gal.length && car) {
    const u = gal.map((v) => String(v).replace(/"/g, "%22"));
    car.querySelector(".carousel-inner").innerHTML = u.map((v, i) => `<div class="carousel-item${i ? "" : " active"}"><img src="${v}" alt="image ${i + 1}" class="d-block img-fluid cursor-pointer" onclick="undangan.guest.modal(this)"></div>`).join("");
    car.querySelector(".carousel-indicators").innerHTML = u.map((_, i) => `<button type="button" data-bs-target="#carousel-image-one" data-bs-slide-to="${i}"${i ? "" : ' class="active" aria-current="true"'} aria-label="Slide ${i + 1}"></button>`).join("");
  }
};

let cache = null;
try { cache = JSON.parse(localStorage.getItem(CK)); } catch {}
if (cache?.d) { try { apply(cache.d, cache.i, cache.g); } catch (e) { console.warn("cache", e); } ready(); }

const c = window.FIREBASE_CONFIG;
if (c && c.projectId) try {
  const V = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [{ initializeApp }, AC, F] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-app-check.js"), import(V + "firebase-firestore.js")]);
  const app = initializeApp(c);
  if (window.FIREBASE_APPCHECK_KEY) try { AC.initializeAppCheck(app, { provider: new AC.ReCaptchaV3Provider(window.FIREBASE_APPCHECK_KEY), isTokenAutoRefreshEnabled: true }); } catch {}
  let db; try { db = F.initializeFirestore(app, { experimentalAutoDetectLongPolling: true }); } catch { db = F.getFirestore(app); }
  const [s, im, gl] = await Promise.all([F.getDoc(F.doc(db, "settings", "site")), F.getDocs(F.collection(db, "images")), F.getDocs(F.query(F.collection(db, "gallery"), F.orderBy("order")))]);
  const d = s.exists() ? s.data() : {}, i = {}, g = gl.docs.slice(0, 2).map((x) => x.data().src);
  im.forEach((x) => (i[x.id] = x.data().data));
  const fresh = { d, i, g };
  try { localStorage.setItem(CK, JSON.stringify(fresh)); } catch { try { localStorage.setItem(CK, JSON.stringify({ d, i: {}, g: [] })); } catch {} } // photos too big? keep at least the text
  // a field/photo removed in the dashboard cannot be "un-applied" in place -> reload once with the fresh cache
  const t = +sessionStorage.getItem("site_rl") || 0, canReload = Date.now() - t > 10000; // never loop
  const changed = cache?.d && (["music", "musicVer", "dataTime"].some((k) => cache.d[k] !== d[k]) || Object.keys(cache.d).some((k) => !(k in d)) || Object.keys(cache.i || {}).some((k) => !(k in i)) || ((cache.g || []).length && !g.length));
  if (changed && canReload) { sessionStorage.setItem("site_rl", Date.now()); location.reload(); }
  else apply(d, i, g);
} catch (e) { console.warn("site-settings:", e); }
ready();
