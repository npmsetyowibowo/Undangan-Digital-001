/* Firestore-backed replacement for the comment API. Intercepts fetch() calls to the sentinel origin
   (body[data-url]) and answers them in the same JSON shape the frontend already expects. */
(() => {
  const ORIGIN = "https://firebase.local";
  const nativeFetch = window.fetch.bind(window);
  const V = "https://www.gstatic.com/firebasejs/10.12.2/";
  const json = (code, body) => new Response(JSON.stringify(body), { status: code, headers: { "Content-Type": "application/json" } });
  const fail = (code, msg) => json(code, { code, data: null, error: [msg] });
  const ok = (code, data) => json(code, { code, data, error: null });

  let sdk = null;
  const loadSDK = async () => {
    if (window.__FB_TEST) return window.__FB_TEST;
    const cfg = window.FIREBASE_CONFIG || {};
    if (!cfg.projectId) throw new Error("Firebase belum dikonfigurasi (assets/js/firebase-config.js).");
    const [{ initializeApp }, A, F, C] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js"), import(V + "firebase-app-check.js")]);
    const app = initializeApp(cfg);
    if (window.FIREBASE_APPCHECK_KEY) try { C.initializeAppCheck(app, { provider: new C.ReCaptchaV3Provider(window.FIREBASE_APPCHECK_KEY), isTokenAutoRefreshEnabled: true }); } catch {}
    const auth = A.getAuth(app), db = (() => { try { return F.initializeFirestore(app, { experimentalAutoDetectLongPolling: true }); } catch { return F.getFirestore(app); } })(), col = F.collection(db, "comments");
    const uid = async () => (auth.currentUser || (await A.signInAnonymously(auth)).user).uid;
    return {
      uid,
      list: async () => (await F.getDocs(F.query(col, F.orderBy("createdAt", "desc"), F.limit(500)))).docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.() ?? new Date() })),
      add: async (data) => (await F.addDoc(col, { ...data, createdAt: F.serverTimestamp() })).id,
      edit: (id, patch) => F.updateDoc(F.doc(db, "comments", id), { ...patch, updatedAt: F.serverTimestamp() }),
      like: (id, n) => F.updateDoc(F.doc(db, "comments", id), { like_count: F.increment(n) }),
      remove: (id) => F.deleteDoc(F.doc(db, "comments", id)),
    };
  };
  const get = async () => (sdk ??= await loadSDK());
  const fmt = (d) => new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
  const view = (c, kids, parent) => ({ uuid: c.id, own: "", name: c.name, presence: !!c.presence, comment: c.comment, created_at: fmt(c.createdAt), is_admin: false, is_parent: parent, gif_url: null, ip: null, user_agent: null, like_count: c.like_count || 0, comments: kids });

  const handle = async (method, url, body) => {
    const p = url.pathname, q = url.searchParams, s = await get();
    if (method === "GET" && p === "/api/v2/config") return ok(200, { can_edit: true, can_delete: true, can_reply: true, tenor_key: "", is_confetti_animation: false, tz: "Asia/Jakarta" });
    if (method === "GET" && p === "/api/v2/comment") {
      const all = await s.list(), ids = new Set(all.map((c) => c.id)), kids = new Map();
      all.filter((c) => c.parent && ids.has(c.parent)).reverse().forEach((c) => kids.set(c.parent, [...(kids.get(c.parent) || []), c]));
      const tree = (c) => view(c, (kids.get(c.id) || []).map(tree), false);
      const parents = all.filter((c) => !c.parent), per = Math.min(+q.get("per") || 10, 50), next = +q.get("next") || 0;
      return ok(200, { count: parents.length, lists: parents.slice(next, next + per).map((c) => ({ ...tree(c), is_parent: true })) });
    }
    if (method === "POST" && p === "/api/comment") {
      const name = String(body.name ?? "").trim(), comment = String(body.comment ?? "").trim();
      if (!name || name.length > 60) return fail(422, "Nama wajib diisi (maks 60 karakter).");
      if (!comment || comment.length > 300) return fail(422, "Ucapan wajib diisi (maks 300 karakter).");
      const doc = { name, comment, presence: body.id ? true : !!body.presence, parent: body.id || null, uid: await s.uid(), like_count: 0 };
      const id = await s.add(doc);
      return ok(201, { ...view({ ...doc, id, createdAt: new Date() }, [], !body.id), own: id });
    }
    const m = p.match(/^\/api\/comment\/([\w-]+)$/);
    if (m && method === "PUT") { const patch = { comment: String(body.comment ?? "").trim().slice(0, 300) }; if (body.presence !== null && body.presence !== undefined) patch.presence = !!body.presence; if (!patch.comment) return fail(422, "Ucapan wajib diisi."); await s.edit(m[1], patch); return ok(200, { status: true }); }
    if (m && method === "DELETE") { await s.remove(m[1]); return ok(200, { status: true }); }
    if (m && method === "POST") { await s.like(m[1], 1); return ok(201, { uuid: m[1] }); }
    if (m && method === "PATCH") { await s.like(m[1], -1); return ok(200, { status: true }); }
    return fail(404, "Fitur ini tidak tersedia (dashboard admin dinonaktifkan).");
  };

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url, location.href);
    if (url.origin !== ORIGIN) return nativeFetch(input, init);
    try { return await handle((init.method || "GET").toUpperCase(), url, init.body ? JSON.parse(init.body) : {}); }
    catch (e) { return fail(e?.code === "permission-denied" ? 403 : 500, e?.code === "permission-denied" ? "Ditolak oleh aturan keamanan Firestore." : String(e?.message || e)); }
  };
})();
