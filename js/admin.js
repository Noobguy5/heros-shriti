/* ══════════════════════════════════════════════════════════════
   ShritiOS Studio — content workshop with real filesystem saving.
   Uses the File System Access API. Never part of the published build.
   ══════════════════════════════════════════════════════════════ */

window.ShritiAdmin = (() => {
  const PUBLISHED = Boolean(window.SHRITIOS_PUBLISHED);
  if (PUBLISHED) {
    const boot = () => {
      document.documentElement.dataset.published = "true";
      const btn = document.getElementById("admin-open");
      if (btn) btn.remove();
      const root = document.getElementById("admin-root");
      if (root) root.remove();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
    return { init: () => {}, open: () => {}, importWallpaper: async () => ({ ok: false, message: "Studio is not in the published edition." }) };
  }

  const DB_NAME = "shritios_studio_db";
  const STORE = "handles";
  const ALLOWED = {
    photos: ["image/"],
    wallpapers: ["image/"],
    videos: ["video/"],
    music: ["audio/"]
  };

  let dirHandle = null;
  let tab = "project";
  let busy = false;
  let templateText = null;
  let status = { text: "", kind: "" };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ── IndexedDB handle storage ───────────────────────────── */
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSet(key, value) {
    try {
      const db = await openDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch {}
  }
  async function idbGet(key) {
    try {
      const db = await openDB();
      return await new Promise((res, rej) => {
        const tx = db.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).get(key);
        req.onsuccess = () => res(req.result || null);
        req.onerror = () => rej(req.error);
      });
    } catch { return null; }
  }

  async function ensurePermission(handle, mode = "readwrite") {
    if (!handle) return false;
    try {
      const opts = { mode };
      if ((await handle.queryPermission(opts)) === "granted") return true;
      if ((await handle.requestPermission(opts)) === "granted") return true;
    } catch {}
    return false;
  }

  let statusAt = 0;

  function paintStatus() {
    const el = $("#adm-status");
    if (!el) return;
    el.textContent = status.text || "Not connected";
    el.className = "adm-status" + (status.kind ? " is-" + status.kind : "");
  }

  function setStatus(text, kind = "") {
    status = { text, kind };
    statusAt = Date.now();
    paintStatus();
  }

  /* ── Folder + file helpers ──────────────────────────────── */
  async function connectFolder(quiet = false) {
    if (!window.showDirectoryPicker) {
      setStatus("This browser cannot open folders. Use Chrome on localhost or HTTPS.", "dirty");
      return false;
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite", id: "shritios-project" });
      try { await handle.getFileHandle("index.html"); }
      catch {
        setStatus("That folder has no index.html. Pick the ShritiOS project folder.", "dirty");
        return false;
      }
      dirHandle = handle;
      await idbSet("projectDir", handle);
      await idbSet("projectName", handle.name);
      setStatus("Connected · " + handle.name, "live");
      if (!quiet) ShritiOS.notify("Studio", "Connected to " + handle.name + ". Imports now copy real files into the project.");
      render();
      return true;
    } catch (err) {
      if (err && err.name === "AbortError") return false;
      setStatus("Could not connect the folder: " + err.message, "dirty");
      return false;
    }
  }

  async function readIndexText() {
    if (!dirHandle) throw new Error("Connect the project folder first.");
    if (!(await ensurePermission(dirHandle))) throw new Error("Permission to write to the folder was not granted.");
    const fh = await dirHandle.getFileHandle("index.html");
    const file = await fh.getFile();
    return file.text();
  }

  async function writeIndexText(text) {
    if (!dirHandle) throw new Error("Connect the project folder first.");
    if (!(await ensurePermission(dirHandle))) throw new Error("Permission to write to the folder was not granted.");
    const fh = await dirHandle.getFileHandle("index.html");
    const writable = await fh.createWritable();
    await writable.write(text);
    await writable.close();
  }

  async function subdir(parts, create = true) {
    let cur = dirHandle;
    for (const part of parts) cur = await cur.getDirectoryHandle(part, { create });
    return cur;
  }

  function cleanName(name) {
    return String(name || "file").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-70);
  }

  async function copyIntoProject(file, folder) {
    if (!dirHandle) throw new Error("Connect the ShritiOS project folder in Studio first, so the file can be copied into it.");
    if (!(await ensurePermission(dirHandle))) throw new Error("The folder needs write permission. Connect it again.");
    const dir = await subdir(["assets", folder]);
    const name = Date.now() + "_" + cleanName(file.name);
    const handle = await dir.getFileHandle(name, { create: true });
    const writable = await handle.createWritable();
    await writable.write(await file.arrayBuffer());
    await writable.close();
    return "assets/" + folder + "/" + name;
  }

  function checkType(file, folder) {
    const allowed = ALLOWED[folder] || [];
    if (!allowed.some((prefix) => (file.type || "").startsWith(prefix))) {
      throw new Error(file.name + " is not the right file type for " + folder + ".");
    }
  }

  /* ── Wallpaper tone ─────────────────────────────────────── */
  function detectTone(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 24; c.height = 16;
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0, 24, 16);
          const d = g.getImageData(0, 0, 24, 16).data;
          let sum = 0;
          for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
          resolve(sum / (d.length / 4) > 138 ? "light" : "dark");
        } catch { resolve("light"); }
      };
      img.onerror = () => resolve("light");
      img.src = src;
    });
  }

  /* ── Public wallpaper import (used by Settings) ─────────── */
  async function importWallpaper(file) {
    try {
      if (!file) return { ok: false, message: "No file selected." };
      checkType(file, "wallpapers");
      const path = await copyIntoProject(file, "wallpapers");
      const id = "wp_" + Date.now().toString(36);
      const tone = await detectTone(path);
      const name = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 26) || "Imported paper";
      ShritiStore.mutate((d) => {
        d.wallpapers.push({ id, name, type: "image", value: path, tone, builtin: false });
      });
      setStatus("Imported wallpaper · " + path, "live");
      render();
      return { ok: true, id, path };
    } catch (err) {
      setStatus(err.message, "dirty");
      return { ok: false, message: err.message };
    }
  }

  /* ── HTML serialisation (the important part) ────────────── */
  function contentJSON() {
    const content = JSON.parse(JSON.stringify(ShritiStore.getContent()));
    const prefs = ShritiStore.getPrefs();
    content.site = {
      defaultWallpaper: prefs.wallpaper,
      defaultLockWallpaper: prefs.lockWallpaper,
      defaultTheme: prefs.theme,
      defaultAccent: prefs.accent
    };
    const json = JSON.stringify(content, null, 2).replace(/<\/script/gi, "<\\/script");
    return json;
  }

  function injectData(html, json, published = false) {
    const marker = 'id="shritios-data"';
    const start = html.indexOf(marker);
    if (start === -1) throw new Error("index.html has no shritios-data script block. Restore the original template.");
    const tagStart = html.lastIndexOf("<script", start);
    const openEnd = html.indexOf(">", start);
    const close = html.indexOf("</script>", openEnd);
    if (tagStart === -1 || openEnd === -1 || close === -1) throw new Error("The data block in index.html is damaged.");
    let out = html.slice(0, openEnd + 1) + "\n" + json + "\n  " + html.slice(close);
    out = out.replace(/(<script id="shritios-pub-flag">)([\s\S]*?)(<\/script>)/, (m, a, b, c) =>
      a + `window.SHRITIOS_PUBLISHED = ${published}; document.documentElement.dataset.published = "${published}";` + c
    );
    if (published) {
      out = out.replace(/[ \t]*<!-- admin-only:start -->[\s\S]*?<!-- admin-only:end -->\s*\n?/g, "");
    }
    return out;
  }

  async function loadTemplate() {
    if (templateText) return templateText;
    try {
      const res = await fetch("index.html", { cache: "no-store" });
      if (res.ok) templateText = await res.text();
    } catch {}
    return templateText;
  }

  async function buildSavedHtml() {
    let base = null;
    if (dirHandle) {
      try { base = await readIndexText(); } catch {}
    }
    if (!base) base = await loadTemplate();
    if (!base) throw new Error("Could not read index.html. Serve the project over http://localhost and try again.");
    if (!base.includes('id="shritios-data"')) throw new Error("index.html is missing the data block.");
    return injectData(base, contentJSON(), false);
  }

  /* ── Save / backup / export ─────────────────────────────── */
  async function writeBackup(text) {
    if (!dirHandle) return null;
    const dir = await subdir(["backups"]);
    const d = new Date();
    const stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "_" +
      String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0") + String(d.getSeconds()).padStart(2, "0");
    const name = "index_" + stamp + ".html";
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(text);
    await w.close();
    return name;
  }

  async function saveProject() {
    if (busy) return;
    if (!dirHandle) {
      setStatus("Connect the project folder before saving.", "dirty");
      return;
    }
    busy = true;
    setStatus("Saving…", "");
    try {
      const original = await readIndexText();
      const backup = await writeBackup(original);
      const html = await buildSavedHtml();
      await writeIndexText(html);
      ShritiStore.markClean();
      setStatus("Saved to index.html" + (backup ? " · backup " + backup : ""), "live");
      ShritiOS.notify("Saved", "index.html is updated. Backups are in the project's backups folder.");
      render();
    } catch (err) {
      setStatus("Save failed: " + err.message, "dirty");
    } finally {
      busy = false;
    }
  }

  async function listBackups() {
    if (!dirHandle) return [];
    try {
      const dir = await subdir(["backups"], false);
      const names = [];
      for await (const entry of dir.values()) {
        if (entry.kind === "file" && entry.name.endsWith(".html")) names.push(entry.name);
      }
      return names.sort().reverse();
    } catch { return []; }
  }

  async function restoreBackup(name) {
    if (!dirHandle) return;
    if (!confirm("Replace the current index.html with " + name + "? The current file will be backed up first.")) return;
    try {
      const dir = await subdir(["backups"], false);
      const fh = await dir.getFileHandle(name);
      const text = await (await fh.getFile()).text();
      const current = await readIndexText();
      await writeBackup(current);
      await writeIndexText(text);
      setStatus("Restored " + name + ". Reload the page to see it.", "live");
      ShritiOS.notify("Restored", name + " is now index.html. Reload the page to load that content.");
      render();
    } catch (err) {
      setStatus("Restore failed: " + err.message, "dirty");
    }
  }

  async function exportPublished() {
    try {
      const base = (await loadTemplate()) || (dirHandle ? await readIndexText() : null);
      if (!base) throw new Error("Could not read the template. Run the site on a local server.");
      const html = injectData(base, contentJSON(), true);
      const blob = new Blob([html], { type: "text/html" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "index.html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      setStatus("Published edition downloaded — no Studio inside.", "live");
      ShritiOS.notify("Exported", "A clean index.html was downloaded. Studio controls are removed.");
    } catch (err) {
      setStatus("Export failed: " + err.message, "dirty");
    }
  }

  /* ── Editor helpers ─────────────────────────────────────── */
  function setDeep(path, value) {
    ShritiStore.mutate((d) => {
      const parts = path.split(".");
      let cur = d;
      for (let i = 0; i < parts.length - 1; i++) {
        const key = /^\d+$/.test(parts[i]) ? Number(parts[i]) : parts[i];
        if (cur[key] == null) cur[key] = {};
        cur = cur[key];
      }
      const last = parts[parts.length - 1];
      cur[last] = value;
    }, { silent: true });
    refreshOS();
  }

  function refreshOS() {
    if (window.ShritiOS) {
      try { ShritiOS.applyPreferences(); ShritiOS.renderSurfaces(); } catch {}
    }
  }

  function field(label, path, value, opts = {}) {
    const id = "f_" + Math.random().toString(36).slice(2, 8);
    if (opts.textarea) {
      return `<div class="adm-field"><label for="${id}">${esc(label)}</label>
        <textarea id="${id}" data-path="${esc(path)}" rows="${opts.rows || 3}" placeholder="${esc(opts.placeholder || "")}">${esc(value || "")}</textarea>
        ${opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : ""}</div>`;
    }
    if (opts.select) {
      return `<div class="adm-field"><label for="${id}">${esc(label)}</label>
        <select id="${id}" data-path="${esc(path)}">${opts.select.map((o) => `<option value="${esc(o)}" ${o === value ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    }
    return `<div class="adm-field"><label for="${id}">${esc(label)}</label>
      <input id="${id}" type="${opts.type || "text"}" value="${esc(value || "")}" data-path="${esc(path)}" placeholder="${esc(opts.placeholder || "")}">
      ${opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : ""}</div>`;
  }

  function bindFields(root) {
    $$("[data-path]", root).forEach((input) => {
      const path = input.dataset.path;
      if (!path || path.includes("Proxy") || path.endsWith(".links")) return;
      input.addEventListener("input", () => {
        let value = input.value;
        if (input.type === "number" || input.dataset.number === "true") value = Number(value);
        setDeep(path, value);
      });
    });
  }

  function rowShell(inner) {
    return `<div class="adm-row">${inner}</div>`;
  }

  function thumb(src, glyph) {
    return src
      ? `<span class="ar-thumb" style="background-image:url('${esc(src)}')"></span>`
      : `<span class="ar-thumb">${ShritiIcons.glyph(glyph || "image", 14)}</span>`;
  }

  /* ── Import file picker ─────────────────────────────────── */
  function pickFiles(folder, accept, multiple, onFiles) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = Boolean(multiple);
    input.addEventListener("change", async () => {
      const files = Array.from(input.files || []);
      if (!files.length) return;
      await onFiles(files);
    });
    input.click();
  }

  async function importPhotos(files) {
    let imported = 0;
    for (const file of files) {
      try {
        checkType(file, "photos");
        const path = await copyIntoProject(file, "photos");
        ShritiStore.mutate((d) => d.photos.push({
          id: "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          src: path,
          album: "Favourites",
          caption: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")
        }));
        imported++;
      } catch (err) {
        setStatus(err.message, "dirty");
      }
    }
    refreshOS();
    render();
    if (imported) {
      setStatus(imported + " photo" + (imported === 1 ? "" : "s") + " copied into assets/photos", "live");
      ShritiOS.notify("Photos", imported + " photo" + (imported === 1 ? "" : "s") + " imported. Press Save to write index.html.");
    }
  }

  async function importVideos(files) {
    let count = 0;
    for (const file of files) {
      try {
        checkType(file, "videos");
        const path = await copyIntoProject(file, "videos");
        ShritiStore.mutate((d) => d.videos.push({
          id: "v_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          title: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          desc: "Imported clip",
          duration: "—",
          src: path,
          thumb: "",
          collection: "Memories"
        }));
        count++;
      } catch (err) { setStatus(err.message, "dirty"); }
    }
    refreshOS(); render();
    if (count) setStatus(count + " video" + (count === 1 ? "" : "s") + " copied into assets/videos", "live");
  }

  async function importMusic(files) {
    let count = 0;
    for (const file of files) {
      try {
        checkType(file, "music");
        const path = await copyIntoProject(file, "music");
        ShritiStore.mutate((d) => d.music.push({
          id: "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          title: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          artist: "ShritiOS Radio",
          src: path,
          art: "",
          duration: "—"
        }));
        count++;
      } catch (err) { setStatus(err.message, "dirty"); }
    }
    refreshOS(); render();
    if (count) setStatus(count + " track" + (count === 1 ? "" : "s") + " copied into assets/music", "live");
  }

  /* ── Tabs ───────────────────────────────────────────────── */
  const TABS = [
    ["project", "Project & boot"],
    ["about", "About me"],
    ["photos", "Photos"],
    ["videos", "Videos"],
    ["music", "Music"],
    ["wallpapers", "Wallpapers"],
    ["letters", "Letters"],
    ["messages", "Messages"],
    ["notes", "Notes"],
    ["files", "Files"],
    ["shritinet", "ShritiNet"],
    ["system", "Backups & export"]
  ];

  let backupsCache = [];

  function render() {
    const root = document.getElementById("admin-root");
    if (!root || root.classList.contains("hidden")) return;
    const c = ShritiStore.getContent();
    const prefs = ShritiStore.getPrefs();
    const dirty = ShritiStore.isDirty();

    root.innerHTML = `
      <div class="adm">
        <header class="adm-top">
          <div class="adm-brand">
            <span class="adm-mark">S</span>
            <div><b>Studio</b><small>ShritiOS workshop</small></div>
          </div>
          <div class="adm-status ${dirHandle ? "is-live" : ""}" id="adm-status">${dirHandle ? "Connected · " + esc(dirHandle.name) : "Folder not connected"}</div>
          <div class="adm-actions">
            <button class="btn tiny" id="adm-undo" ${ShritiStore.canUndo() ? "" : "disabled"}>Undo</button>
            <button class="btn tiny" id="adm-redo" ${ShritiStore.canRedo() ? "" : "disabled"}>Redo</button>
            <button class="btn tiny" id="adm-connect">${dirHandle ? "Reconnect folder" : "Connect folder"}</button>
            <button class="btn tiny primary" id="adm-save" ${dirHandle ? "" : "disabled"}>Save to project</button>
            <button class="btn tiny" id="adm-export">Export published</button>
            <button class="btn tiny ink" id="adm-close">Preview OS</button>
          </div>
        </header>
        <div class="adm-body">
          <nav class="adm-nav" aria-label="Studio sections">
            <span class="tiny-label">Content</span>
            ${TABS.map(([id, label]) => `<button class="adm-nav-item ${tab === id ? "is-on" : ""}" data-tab="${id}">${label}</button>`).join("")}
          </nav>
          <main class="adm-main" id="adm-main"></main>
          <aside class="adm-preview">
            <span class="tiny-label">Live look</span>
            <div class="ap-screen" style="background-image:url('${esc((c.wallpapers.find((w) => w.id === prefs.wallpaper) || {}).value || "")}')">
              <div class="ap-glass"></div>
            </div>
            <div class="ap-meta"><b>${esc(c.wallpapers.find((w) => w.id === prefs.wallpaper)?.name || "No wallpaper")}</b>Desktop paper · ${esc(prefs.theme)} mode</div>
            <div class="ap-stats">
              <div class="ap-stat"><b>${c.photos.filter((p) => p.src).length}</b><span>Photos</span></div>
              <div class="ap-stat"><b>${c.videos.filter((v) => v.src).length}</b><span>Videos</span></div>
              <div class="ap-stat"><b>${c.music.filter((m) => m.src).length}</b><span>Tracks</span></div>
              <div class="ap-stat"><b>${c.wallpapers.length}</b><span>Papers</span></div>
            </div>
            <div class="ap-actions">
              <button class="btn tiny" id="ap-wallpaper">Wallpapers</button>
              <button class="btn tiny" id="ap-preview">Open the OS</button>
              <button class="btn tiny" id="ap-save">Save to index.html</button>
            </div>
            <p class="ap-meta" style="margin-top:12px">${dirHandle ? "<b>Real saving is on.</b>Imports copy into the project, and Save writes index.html with a backup." : "<b>Saving is off.</b>Connect the project folder to copy media and write index.html."}</p>
          </aside>
        </div>
      </div>`;

    $("#adm-connect").onclick = () => connectFolder();
    $("#adm-save").onclick = saveProject;
    $("#adm-export").onclick = exportPublished;
    $("#adm-close").onclick = close;
    $("#adm-undo").onclick = () => { if (ShritiStore.undo()) { refreshOS(); render(); } };
    $("#adm-redo").onclick = () => { if (ShritiStore.redo()) { refreshOS(); render(); } };
    $$("[data-tab]").forEach((b) => b.onclick = () => { tab = b.dataset.tab; render(); });

    const main = $("#adm-main");
    main.innerHTML = renderTab(c, prefs);
    bindFields(main);
    wireTab(main, c, prefs);
    // a fresh message (Saved / Imported / Restored) stays visible across the re-render
    if (status.text && Date.now() - statusAt < 8000) paintStatus();
    else setStatus(dirHandle ? (dirty ? "Unsaved changes · " + dirHandle.name : "Connected · " + dirHandle.name) : "Folder not connected", dirHandle ? (dirty ? "dirty" : "live") : "");

    const preview = $("#ap-preview");
    if (preview) preview.onclick = close;
    const psave = $("#ap-save");
    if (psave) psave.onclick = saveProject;
    const pwall = $("#ap-wallpaper");
    if (pwall) pwall.onclick = () => { tab = "wallpapers"; render(); };

    if (tab === "system" && !backupsCache.length && dirHandle) {
      listBackups().then((names) => {
        backupsCache = names;
        if (tab === "system") render();
      });
    }
  }

  function renderTab(c, prefs) {
    switch (tab) {
      case "project":
        return `
          <h2>Project & boot</h2>
          <p class="lead">The small facts at the edges of the system, plus the lines shown while it starts.</p>
          <div class="adm-section">
            <div class="adm-grid">
              ${field("System name", "meta.osName", c.meta.osName)}
              ${field("Version", "meta.version", c.meta.version)}
              ${field("Edition", "meta.edition", c.meta.edition)}
              ${field("Owner name", "meta.ownerName", c.meta.ownerName)}
              ${field("Creator name", "meta.creatorName", c.meta.creatorName)}
              ${field("Footer note", "meta.footerNote", c.meta.footerNote)}
            </div>
            ${field("Lock screen line", "meta.lockLine", c.meta.lockLine)}
            ${field("Profile picture", "meta.avatarUrl", c.meta.avatarUrl, { hint: "Type a relative path, or import a photo below." })}
            <button class="btn tiny" id="imp-avatar">Import profile picture</button>
          </div>
          <div class="adm-section">
            <span class="tiny-label">Boot messages · one per line</span>
            ${field("", "bootLineProxy", (c.bootMessages || []).join("\n"), { textarea: true, rows: 6 })}
            <p class="hint" style="font-size:10px;color:var(--ink-3)">These appear in order on the boot screen.</p>
          </div>
          <div class="adm-note">${dirHandle ? "<b>Saving enabled.</b> Changes are written to index.html only when you press Save." : "<b>Connect the folder</b> to enable permanent saving and media copying."}</div>`;
      case "about":
        return `
          <h2>About me</h2>
          <p class="lead">The profile, the traits and the fake system telemetry. All editable, all optional.</p>
          <div class="adm-section">
            ${field("Headline", "about.headline", c.about.headline)}
            ${field("Tagline", "about.tagline", c.about.tagline)}
            ${field("Bio", "about.bio", c.about.bio, { textarea: true, rows: 5 })}
          </div>
          <div class="adm-section">
            <span class="tiny-label">Traits</span>
            ${c.about.traits.map((t, i) => rowShell(`
              <div class="ar-fields">
                <input value="${esc(t.label)}" data-path="about.traits.${i}.label" aria-label="Trait ${i + 1} label" style="width:130px">
                <input value="${esc(t.detail)}" data-path="about.traits.${i}.detail" aria-label="Trait ${i + 1} detail">
              </div>
              <button class="btn tiny" data-remove="about.traits.${i}">Remove</button>`)).join("")}
            <button class="btn tiny" data-add="trait">+ Add trait</button>
          </div>
          <div class="adm-section">
            <span class="tiny-label">Telemetry meters</span>
            ${c.about.stats.map((s, i) => rowShell(`
              <div class="ar-fields">
                <input value="${esc(s.label)}" data-path="about.stats.${i}.label" aria-label="Stat label" style="width:150px">
                <input type="number" min="0" max="100" value="${Number(s.value) || 0}" data-path="about.stats.${i}.value" data-number="true" aria-label="Stat value" style="width:70px">
              </div>
              <button class="btn tiny" data-remove="about.stats.${i}">Remove</button>`)).join("")}
            <button class="btn tiny" data-add="stat">+ Add meter</button>
          </div>
          <div class="adm-section">
            <span class="tiny-label">Field notes</span>
            ${c.about.observations.map((o, i) => rowShell(`
              <input value="${esc(o)}" data-path="about.observations.${i}" aria-label="Observation ${i + 1}" style="flex:1">
              <button class="btn tiny" data-remove="about.observations.${i}">Remove</button>`)).join("")}
            <button class="btn tiny" data-add="observation">+ Add note</button>
          </div>`;
      case "photos":
        return `
          <h2>Photos</h2>
          <p class="lead">Each import is physically copied into <b>assets/photos</b>. Captions and albums are saved with the content.</p>
          <button class="adm-drop" id="imp-photos"><b>Import photographs</b><span>JPEG, PNG, WebP, AVIF · multiple files · copied into the project</span></button>
          <div class="adm-section">
            ${c.photos.map((p, i) => rowShell(`
              ${thumb(p.src)}
              <div class="ar-fields">
                <input value="${esc(p.caption)}" data-path="photos.${i}.caption" aria-label="Caption ${i + 1}" placeholder="Caption">
                <input value="${esc(p.album)}" data-path="photos.${i}.album" aria-label="Album ${i + 1}" placeholder="Album" style="max-width:130px">
              </div>
              <button class="btn tiny" data-remove="photos.${i}">Remove</button>
              ${p.src ? `<button class="btn tiny" data-clear="photos.${i}.src">Clear file</button>` : ""}
            `)).join("") || `<p class="lead">No photos yet.</p>`}
            <button class="btn tiny" data-add="photo">+ Empty slot</button>
          </div>`;
      case "videos":
        return `
          <h2>Videos</h2>
          <p class="lead">MP4 or WebM clips are copied into <b>assets/videos</b> and played inside the OS.</p>
          <button class="adm-drop" id="imp-videos"><b>Import a video</b><span>MP4, WebM, OGG · copied into the project</span></button>
          <div class="adm-section">
            ${c.videos.map((v, i) => `
              <div class="adm-row" style="align-items:flex-start">
                ${thumb(v.thumb, "play")}
                <div class="ar-fields" style="flex-direction:column;align-items:stretch">
                  <input value="${esc(v.title)}" data-path="videos.${i}.title" placeholder="Title">
                  <input value="${esc(v.desc)}" data-path="videos.${i}.desc" placeholder="Description">
                  <div style="display:flex;gap:6px">
                    <input value="${esc(v.duration)}" data-path="videos.${i}.duration" placeholder="0:00" style="max-width:80px">
                    <input value="${esc(v.collection)}" data-path="videos.${i}.collection" placeholder="Collection">
                    <input value="${esc(v.thumb)}" data-path="videos.${i}.thumb" placeholder="Thumbnail path">
                  </div>
                  <div class="ar-s">${v.src ? esc(v.src) : "No file attached"}</div>
                </div>
                <button class="btn tiny" data-remove="videos.${i}">Remove</button>
              </div>`).join("") || `<p class="lead">No videos yet.</p>`}
            <button class="btn tiny" data-add="video">+ Empty slot</button>
          </div>`;
      case "music":
        return `
          <h2>Music</h2>
          <p class="lead">Tracks are copied into <b>assets/music</b>. The player is shared with the dock widget and the Dynamic Island.</p>
          <button class="adm-drop" id="imp-music"><b>Import audio</b><span>MP3, M4A, OGG, WAV · multiple files</span></button>
          <div class="adm-section">
            ${c.music.map((m, i) => `
              <div class="adm-row">
                ${thumb(m.art, "sparkle")}
                <div class="ar-fields" style="flex-direction:column;align-items:stretch">
                  <input value="${esc(m.title)}" data-path="music.${i}.title" placeholder="Title">
                  <input value="${esc(m.artist)}" data-path="music.${i}.artist" placeholder="Artist">
                  <div style="display:flex;gap:6px">
                    <input value="${esc(m.duration)}" data-path="music.${i}.duration" placeholder="3:18" style="max-width:80px">
                    <input value="${esc(m.art)}" data-path="music.${i}.art" placeholder="Cover art path">
                  </div>
                  <div class="ar-s">${m.src ? esc(m.src) : "No file attached"}</div>
                </div>
                <button class="btn tiny" data-remove="music.${i}">Remove</button>
              </div>`).join("") || `<p class="lead">No tracks yet.</p>`}
            <button class="btn tiny" data-add="track">+ Empty track</button>
          </div>`;
      case "wallpapers":
        return `
          <h2>Wallpapers</h2>
          <p class="lead">Built-in papers live in <b>assets/wallpapers</b>. Imported photographs are copied there too, and the path is saved in index.html.</p>
          <button class="adm-drop" id="imp-wall"><b>Import a wallpaper</b><span>Image files · copied into assets/wallpapers · applies instantly</span></button>
          <div class="adm-section">
            <span class="tiny-label">Library</span>
            <div class="wp-picker">
              ${c.wallpapers.map((w) => `
                <button class="wp-pick ${prefs.wallpaper === w.id ? "is-on" : ""}" data-wp="${esc(w.id)}">
                  <span class="wpp-img" style="background-image:url('${esc(w.value)}')"></span>
                  <span class="wpp-n">${esc(w.name)}${w.builtin ? "" : " · imported"}</span>
                  ${prefs.wallpaper === w.id ? `<span class="wpp-tag">Desktop</span>` : prefs.lockWallpaper === w.id ? `<span class="wpp-tag">Lock</span>` : ""}
                </button>`).join("")}
            </div>
            <div class="adm-row" style="margin-top:10px">
              <span class="ar-s" style="flex:1">Choose a paper, then set it as the desktop or lock screen. These become the defaults in the published edition.</span>
              <button class="btn tiny" id="wp-desktop">Set desktop</button>
              <button class="btn tiny" id="wp-lock">Set lock</button>
            </div>
          </div>
          <div class="adm-section">
            <span class="tiny-label">Library details</span>
            ${c.wallpapers.map((w, i) => rowShell(`
              ${thumb(w.value)}
              <div class="ar-fields">
                <input value="${esc(w.name)}" data-path="wallpapers.${i}.name" aria-label="Wallpaper name">
                <input value="${esc(w.value)}" data-path="wallpapers.${i}.value" aria-label="Wallpaper path" style="max-width:260px">
              </div>
              <select data-path="wallpapers.${i}.tone" aria-label="Wallpaper tone" style="padding:6px;border-radius:7px;border:1px solid var(--line)">
                <option value="light" ${w.tone !== "dark" ? "selected" : ""}>light text</option>
                <option value="dark" ${w.tone === "dark" ? "selected" : ""}>dark text</option>
              </select>
              ${w.builtin ? "" : `<button class="btn tiny" data-wp-remove="${esc(w.id)}">Remove</button>`}
            `)).join("")}
          </div>`;
      case "letters":
        return `
          <h2>Letters</h2>
          <p class="lead">Notes that open like paper. They are intentionally separate from messages.</p>
          ${c.letters.map((l, i) => `
            <div class="adm-row" style="flex-direction:column;align-items:stretch;gap:7px">
              <div style="display:flex;gap:6px">
                <input value="${esc(l.title)}" data-path="letters.${i}.title" placeholder="Title" style="font-weight:600">
                <input value="${esc(l.date)}" data-path="letters.${i}.date" placeholder="Date label" style="max-width:150px">
                <input value="${esc(l.open)}" data-path="letters.${i}.open" placeholder="Rail label" style="max-width:130px">
              </div>
              <textarea data-path="letters.${i}.body" rows="5" style="padding:8px;border-radius:8px;border:1px solid var(--line);font-size:11px;user-select:text">${esc(l.body)}</textarea>
              <button class="btn tiny" data-remove="letters.${i}" style="align-self:flex-start">Remove letter</button>
            </div>`).join("")}
          <button class="btn tiny" data-add="letter">+ Add letter</button>`;
      case "messages":
        return `
          <h2>Messages</h2>
          <p class="lead">The conversation thread from the creator, plus the quick replies at the bottom.</p>
          ${c.messages.map((m, i) => rowShell(`
            <div class="ar-fields" style="flex-direction:column;align-items:stretch">
              <input value="${esc(m.text)}" data-path="messages.${i}.text" placeholder="Message">
              <div style="display:flex;gap:6px">
                <select data-path="messages.${i}.sender" style="max-width:120px;padding:5px;border-radius:6px;border:1px solid var(--line)">
                  <option value="piyu" ${m.sender === "piyu" ? "selected" : ""}>from creator</option>
                  <option value="shriti" ${m.sender === "shriti" ? "selected" : ""}>from owner</option>
                </select>
                <input value="${esc(m.time)}" data-path="messages.${i}.time" placeholder="09:41" style="max-width:90px">
              </div>
            </div>
            <button class="btn tiny" data-remove="messages.${i}">Remove</button>`)).join("")}
          <button class="btn tiny" data-add="message">+ Add message</button>
          <div class="adm-section" style="margin-top:18px">
            <span class="tiny-label">Quick replies</span>
            ${(c.quickReplies || []).map((q, i) => rowShell(`
              <div class="ar-fields">
                <input value="${esc(q.label)}" data-path="quickReplies.${i}.label" placeholder="Button label">
                <input value="${esc(q.reply)}" data-path="quickReplies.${i}.reply" placeholder="Reply">
              </div>
              <button class="btn tiny" data-remove="quickReplies.${i}">Remove</button>`)).join("")}
            <button class="btn tiny" data-add="reply">+ Add reply</button>
          </div>`;
      case "notes":
        return `
          <h2>Notes</h2>
          <p class="lead">The starting notes on the board. Notes made inside the OS are stored as drafts until you save here.</p>
          ${c.notes.map((n, i) => `
            <div class="adm-row" style="flex-direction:column;align-items:stretch;gap:7px">
              <div style="display:flex;gap:6px">
                <input value="${esc(n.title)}" data-path="notes.${i}.title" placeholder="Title" style="font-weight:600">
                <select data-path="notes.${i}.color" style="padding:5px;border-radius:6px;border:1px solid var(--line)">
                  ${["butter", "blush", "mint", "lilac", "sky", "paper"].map((k) => `<option value="${k}" ${n.color === k ? "selected" : ""}>${k}</option>`).join("")}
                </select>
                <button class="btn tiny" data-toggle="notes.${i}.pinned">${n.pinned ? "Pinned" : "Pin"}</button>
              </div>
              <textarea data-path="notes.${i}.body" rows="3" style="padding:8px;border-radius:8px;border:1px solid var(--line);font-size:11px;user-select:text">${esc(n.body)}</textarea>
              <button class="btn tiny" data-remove="notes.${i}" style="align-self:flex-start">Remove note</button>
            </div>`).join("")}
          <button class="btn tiny" data-add="note">+ Add note</button>`;
      case "files":
        return `
          <h2>Files</h2>
          <p class="lead">The fictional filesystem in My Files. Folders are created from the folder names you type.</p>
          ${c.files.map((f, i) => `
            <div class="adm-row" style="flex-direction:column;align-items:stretch;gap:7px">
              <div style="display:flex;gap:6px">
                <input value="${esc(f.folder)}" data-path="files.${i}.folder" placeholder="Folder" style="max-width:170px">
                <input value="${esc(f.name)}" data-path="files.${i}.name" placeholder="File name" style="font-weight:600">
                <input value="${esc(f.kind || "text")}" data-path="files.${i}.kind" placeholder="kind" style="max-width:90px">
              </div>
              <textarea data-path="files.${i}.content" rows="3" style="padding:8px;border-radius:8px;border:1px solid var(--line);font-size:11px;user-select:text">${esc(f.content)}</textarea>
              <button class="btn tiny" data-remove="files.${i}" style="align-self:flex-start">Remove file</button>
            </div>`).join("")}
          <button class="btn tiny" data-add="file">+ Add file</button>`;
      case "shritinet":
        return `
          <h2>ShritiNet</h2>
          <p class="lead">The pages inside the little browser. URLs start with <b>shriti://</b>.</p>
          ${c.shritinet.map((s, i) => `
            <div class="adm-row" style="flex-direction:column;align-items:stretch;gap:7px">
              <div style="display:flex;gap:6px">
                <input value="${esc(s.title)}" data-path="shritinet.${i}.title" placeholder="Title" style="font-weight:600">
                <input value="${esc(s.url)}" data-path="shritinet.${i}.url" placeholder="shriti://page" style="max-width:170px">
                <input value="${esc(s.host || "")}" data-path="shritinet.${i}.host" placeholder="host" style="max-width:90px">
              </div>
              <input value="${esc(s.summary)}" data-path="shritinet.${i}.summary" placeholder="Summary">
              <textarea data-path="shritinet.${i}.content" rows="3" style="padding:8px;border-radius:8px;border:1px solid var(--line);font-size:11px;user-select:text">${esc(s.content)}</textarea>
              <div style="display:flex;gap:6px;align-items:center">
                <input value="${esc((s.links || []).join(", "))}" data-path="shritinet.${i}.links" placeholder="shriti://one, shriti://two" style="flex:1">
                <button class="btn tiny" data-remove="shritinet.${i}">Remove</button>
              </div>
            </div>`).join("")}
          <button class="btn tiny" data-add="page">+ Add page</button>`;
      case "system":
      default:
        return `
          <h2>Backups & export</h2>
          <p class="lead">The project stays yours. Backups are written into the folder, and the published edition leaves Studio behind.</p>
          <div class="adm-section">
            <span class="tiny-label">Project</span>
            <div class="adm-row">
              <span class="ar-s" style="flex:1">${dirHandle ? "Connected to <b>" + esc(dirHandle.name) + "</b>" : "No folder connected. Saving and imports are disabled."}</span>
              <button class="btn tiny" id="sys-connect">${dirHandle ? "Reconnect" : "Connect folder"}</button>
              <button class="btn tiny primary" id="sys-save" ${dirHandle ? "" : "disabled"}>Save now</button>
            </div>
            <button class="adm-drop" id="sys-export" style="margin-top:6px"><b>Export the published edition</b><span>Downloads index.html with content baked in, Studio removed</span></button>
          </div>
          <div class="adm-section">
            <span class="tiny-label">Backups</span>
            <div class="adm-backups">
              ${backupsCache.length ? backupsCache.map((n) => `
                <div class="adm-backup-row"><span class="ab-date">${esc(n)}</span><button class="btn tiny" data-restore="${esc(n)}">Restore</button></div>`).join("")
                : `<p class="lead" style="margin:0">${dirHandle ? "No backups yet. The first save creates one." : "Connect the folder to list backups."}</p>`}
            </div>
          </div>
          <div class="adm-section">
            <span class="tiny-label">Danger-free resets</span>
            <div class="adm-row">
              <span class="ar-s" style="flex:1">Restore default content in memory. Your files on disk are untouched until you save.</span>
              <button class="btn tiny" id="sys-reset-content">Reset content</button>
            </div>
          </div>
          <div class="adm-note">${c.wallpapers.length} wallpapers · ${c.photos.filter((p) => p.src).length} imported photos · ${c.music.filter((m) => m.src).length} audio files · ${c.videos.filter((v) => v.src).length} videos</div>`;
    }
  }

  function wireTab(main, c, prefs) {
    /* generic array edits */
    $$("[data-remove]", main).forEach((b) => b.onclick = () => {
      const path = b.dataset.remove.split(".");
      const index = Number(path.pop());
      ShritiStore.mutate((d) => {
        let arr = d;
        for (const key of path) arr = arr[key];
        if (Array.isArray(arr)) arr.splice(index, 1);
      });
      refreshOS(); render();
    });
    $$("[data-clear]", main).forEach((b) => b.onclick = () => { setDeep(b.dataset.clear, ""); render(); });
    $$("[data-toggle]", main).forEach((b) => {
      b.onclick = () => {
        const parts = b.dataset.toggle.split(".");
        const key = parts.pop();
        let cur = ShritiStore.getContent();
        for (const p of parts) cur = cur[p];
        setDeep(b.dataset.toggle, !cur[key]);
        render();
      };
    });
    $$("[data-wp]", main).forEach((b) => b.onclick = () => {
      ShritiStore.setPrefs({ wallpaper: b.dataset.wp });
      window.ShritiOS.applyPreferences();
      render();
    });
    $$("[data-wp-remove]", main).forEach((b) => b.onclick = () => {
      const id = b.dataset.wpRemove;
      ShritiStore.mutate((d) => { d.wallpapers = d.wallpapers.filter((w) => w.id !== id); });
      if (prefs.wallpaper === id) ShritiStore.setPrefs({ wallpaper: (c.wallpapers[0] || {}).id || "wp-silk" });
      refreshOS(); render();
    });
    const setDesktop = $("#wp-desktop");
    if (setDesktop) setDesktop.onclick = () => {
      const id = prefs.wallpaper;
      ShritiStore.setPrefs({ wallpaper: id });
      window.ShritiOS.applyPreferences();
      setStatus("Desktop wallpaper set. It becomes the published default when you save.", "live");
      render();
    };
    const setLock = $("#wp-lock");
    if (setLock) setLock.onclick = () => {
      const id = prefs.wallpaper;
      ShritiStore.setPrefs({ lockWallpaper: id });
      window.ShritiOS.applyPreferences();
      setStatus("Lock screen wallpaper set. Save to keep it.", "live");
      render();
    };
    $$("[data-restore]", main).forEach((b) => b.onclick = () => restoreBackup(b.dataset.restore));

    /* add buttons */
    $$("[data-add]", main).forEach((b) => b.onclick = () => {
      const kind = b.dataset.add;
      ShritiStore.mutate((d) => {
        if (kind === "trait") d.about.traits.push({ id: "t" + Date.now(), label: "New trait", detail: "Describe it here." });
        if (kind === "stat") d.about.stats.push({ label: "New meter", value: 50 });
        if (kind === "observation") d.about.observations.push("A new observation.");
        if (kind === "photo") d.photos.push({ id: "p_" + Date.now(), src: "", album: "Favourites", caption: "New photo slot" });
        if (kind === "video") d.videos.push({ id: "v_" + Date.now(), title: "New video", desc: "", duration: "0:00", src: "", thumb: "", collection: "Memories" });
        if (kind === "track") d.music.push({ id: "m_" + Date.now(), title: "New track", artist: "Unknown", src: "", art: "", duration: "0:00" });
        if (kind === "letter") d.letters.push({ id: "l" + Date.now(), date: "Today", title: "A new letter", open: "Open", body: "Write the letter here." });
        if (kind === "message") d.messages.push({ id: "msg" + Date.now(), sender: "piyu", text: "New message", time: "12:00" });
        if (kind === "reply") d.quickReplies.push({ label: "New reply", reply: "A reply." });
        if (kind === "note") d.notes.push({ id: "n_" + Date.now(), title: "New note", body: "", date: "Today", pinned: false, color: "butter" });
        if (kind === "file") d.files.push({ id: "f_" + Date.now(), folder: "Shriti Files", name: "New_File.txt", kind: "text", content: "" });
        if (kind === "page") d.shritinet.push({ id: "w" + Date.now(), url: "shriti://new", title: "New page", host: "new", summary: "", content: "", links: [] });
      });
      refreshOS(); render();
    });

    /* imports */
    const impPhotos = $("#imp-photos");
    if (impPhotos) impPhotos.onclick = () => pickFiles("photos", "image/*", true, importPhotos);
    const impVideos = $("#imp-videos");
    if (impVideos) impVideos.onclick = () => pickFiles("videos", "video/*", true, importVideos);
    const impMusic = $("#imp-music");
    if (impMusic) impMusic.onclick = () => pickFiles("music", "audio/*", true, importMusic);
    const impWall = $("#imp-wall");
    if (impWall) impWall.onclick = () => pickFiles("wallpapers", "image/*", false, async (files) => {
      const res = await importWallpaper(files[0]);
      if (res.ok) {
        ShritiStore.setPrefs({ wallpaper: res.id });
        refreshOS();
        render();
        ShritiOS.notify("Wallpaper", res.path + " imported and applied. Press Save to keep it.");
      }
    });
    const impAvatar = $("#imp-avatar");
    if (impAvatar) impAvatar.onclick = () => pickFiles("photos", "image/*", false, async (files) => {
      try {
        const path = await copyIntoProject(files[0], "photos");
        setDeep("meta.avatarUrl", path);
        render();
        setStatus("Profile picture imported.", "live");
      } catch (err) { setStatus(err.message, "dirty"); }
    });

    /* boot messages proxy */
    const bootProxy = $('[data-path="bootLineProxy"]', main);
    if (bootProxy) {
      bootProxy.addEventListener("input", () => {
        const lines = bootProxy.value.split("\n").map((s) => s.trim()).filter(Boolean);
        ShritiStore.mutate((d) => { d.bootMessages = lines; }, { silent: true });
      });
    }

    /* shritinet links are comma separated */
    const linkInput = $('[data-path$=".links"]', main);
    if (linkInput) {
      const path = linkInput.dataset.path;
      linkInput.addEventListener("input", () => {
        const links = linkInput.value.split(",").map((s) => s.trim()).filter(Boolean);
        setDeep(path, links);
      });
    }

    const sysConnect = $("#sys-connect");
    if (sysConnect) sysConnect.onclick = () => connectFolder();
    const sysSave = $("#sys-save");
    if (sysSave) sysSave.onclick = saveProject;
    const sysExport = $("#sys-export");
    if (sysExport) sysExport.onclick = exportPublished;
    const sysReset = $("#sys-reset-content");
    if (sysReset) sysReset.onclick = () => {
      if (!confirm("Reset all content in memory to the factory version? Files on disk are not touched until you save.")) return;
      ShritiStore.setContentFromDefaults();
      refreshOS(); render();
    };
  }

  /* ── Open / close ───────────────────────────────────────── */
  function open(startTab) {
    if (startTab) tab = startTab;
    const root = document.getElementById("admin-root");
    if (!root) return;
    root.classList.remove("hidden");
    document.body.classList.add("is-studio");
    document.getElementById("shell").style.visibility = "hidden";
    document.getElementById("mobile").style.visibility = "hidden";
    if (!backupsCache.length && dirHandle) listBackups().then((n) => { backupsCache = n; if (!root.classList.contains("hidden")) render(); });
    render();
  }

  function close() {
    const root = document.getElementById("admin-root");
    if (root) root.classList.add("hidden");
    document.body.classList.remove("is-studio");
    document.getElementById("shell").style.visibility = "";
    document.getElementById("mobile").style.visibility = "";
    refreshOS();
  }

  async function init() {
    const btn = document.getElementById("admin-open");
    if (btn) btn.onclick = () => open("project");
    const remembered = await idbGet("projectDir");
    const name = await idbGet("projectName");
    if (remembered) {
      dirHandle = remembered;
      setStatus("Folder remembered: " + (name || remembered.name) + ". Open Studio and press Reconnect.", "");
    }
  }

  return { init, open, close, importWallpaper, connectFolder, saveProject, exportPublished };
})();
