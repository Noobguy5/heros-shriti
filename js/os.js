/* ══════════════════════════════════════════════════════════════
   ShritiOS — shell: boot, lock, windows, island, overlays, phone
   ══════════════════════════════════════════════════════════════ */

window.ShritiOS = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const mqMobile = window.matchMedia("(max-width: 768px)");
  const isMobile = () => mqMobile.matches;
  const reduceMotion = () => {
    const prefs = ShritiStore.getPrefs();
    return prefs.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };
  const esc = (v) => ShritiApps.esc(v);

  const desktopShortcuts = ["photos", "letters", "notes", "recycle"];

  const wins = new Map();
  let zTop = 120;
  let activeId = null;
  let notifications = [];
  let islandTimer = null;
  let logoClicks = 0;
  let booted = false;
  let musicTimer = null;
  let mobileApp = null;

  /* ── Audio ──────────────────────────────────────────────── */
  let ctx = null;
  function audioCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  function chime(freq = 523.25) {
    const prefs = ShritiStore.getPrefs();
    if (!prefs.sounds) return;
    const ac = audioCtx();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ac.currentTime + 0.16);
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.05 * (prefs.volume ?? 0.6), ac.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + 0.34);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.36);
    } catch {}
  }
  function click(freq = 420) {
    const prefs = ShritiStore.getPrefs();
    if (!prefs.sounds) return;
    const ac = audioCtx();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      gain.gain.setValueAtTime(0.018 * (prefs.volume ?? 0.6), ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0005, ac.currentTime + 0.09);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.1);
    } catch {}
  }

  /* ── Music engine ───────────────────────────────────────── */
  const audio = new Audio();
  audio.preload = "metadata";
  let trackIdx = 0;
  let playing = false;
  let shuffle = false;
  let repeat = false;

  function tracks() { return ShritiStore.getContent().music || []; }

  function loadTrack(index, autoPlay = false) {
    const list = tracks();
    if (!list.length) return;
    trackIdx = ((index % list.length) + list.length) % list.length;
    const t = list[trackIdx];
    if (t.src) {
      audio.src = t.src;
      if (autoPlay) audio.play().then(() => { playing = true; syncMusic(); }).catch(() => { playing = false; syncMusic(); });
    } else {
      audio.pause();
      audio.removeAttribute("src");
      playing = false;
      if (autoPlay) notify("Music", "That track has no audio file yet. Add one in Studio → Music.");
      syncMusic();
    }
    syncMusic();
  }

  function togglePlay() {
    const list = tracks();
    const t = list[trackIdx];
    if (!t) return;
    if (t.src) {
      if (audio.paused) {
        if (!audio.src) audio.src = t.src;
        audio.volume = ShritiStore.getPrefs().volume ?? 0.6;
        audio.play().then(() => { playing = true; syncMusic(); }).catch(() => {
          playing = false; syncMusic();
          notify("Music", "The browser blocked playback. Press play again.");
        });
      } else { audio.pause(); playing = false; syncMusic(); }
    } else {
      playing = false;
      syncMusic();
      notify("Music", "This slot has no audio file yet. Add one in Studio → Music.");
    }
  }

  function syncMusic() {
    const list = tracks();
    const t = list[trackIdx] || { title: "Nothing playing", artist: "ShritiOS" };
    const wt = $("#wm-title");
    const wa = $("#wm-artist");
    if (wt) wt.textContent = t.title;
    if (wa) wa.textContent = t.artist;
    const art = $("#wm-art");
    if (art) {
      art.innerHTML = t.art ? `<img src="${esc(t.art)}" alt="">` : `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#1a1017"/><circle cx="20" cy="20" r="6.5" fill="none" stroke="rgba(255,255,255,.32)"/><circle cx="20" cy="20" r="2" fill="#e9b7c8"/></svg>`;
      art.classList.toggle("is-spinning", playing);
    }
    const btn = $("#wm-play");
    if (btn) btn.innerHTML = ShritiIcons.glyph(playing ? "pause" : "play", 13);
    const eq = $("#wg-eq");
    if (eq) eq.classList.toggle("is-on", playing);
    updateIsland();
    document.dispatchEvent(new CustomEvent("shritios:track", { detail: { playing, index: trackIdx } }));
  }

  audio.addEventListener("ended", () => {
    const list = tracks();
    if (!list.length) return;
    if (repeat) loadTrack(trackIdx, true);
    else if (shuffle) loadTrack(Math.floor(Math.random() * list.length), true);
    else loadTrack(trackIdx + 1, true);
  });
  audio.addEventListener("play", () => { playing = true; syncMusic(); });
  audio.addEventListener("pause", () => { playing = false; syncMusic(); });

  /* ── Wallpaper ──────────────────────────────────────────── */
  const toneCache = new Map();
  function detectTone(url) {
    return new Promise((resolve) => {
      if (toneCache.has(url)) return resolve(toneCache.get(url));
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 24; c.height = 16;
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0, 24, 16);
          const data = g.getImageData(0, 0, 24, 16).data;
          let sum = 0;
          for (let i = 0; i < data.length; i += 4) sum += (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
          const lum = sum / (data.length / 4);
          const tone = lum > 138 ? "light" : "dark";
          toneCache.set(url, tone);
          resolve(tone);
        } catch { resolve("light"); }
      };
      img.onerror = () => resolve("light");
      img.src = url;
    });
  }

  function wallpaperById(id) {
    const list = ShritiStore.getContent().wallpapers || [];
    return list.find((w) => w.id === id) || list[0] || null;
  }

  let wallFront = 0;
  let wallLayers = [];

  function paintDesktopWallpaper(wp, prefs) {
    const hostEl = $("#wallpaper");
    if (!hostEl) return;
    if (!wallLayers.length) {
      hostEl.innerHTML = '<div class="wall-layer"></div><div class="wall-layer"></div>';
      wallLayers = $$(".wall-layer", hostEl);
    }
    const next = 1 - wallFront;
    const layer = wallLayers[next];
    const prev = wallLayers[wallFront];
    const bg = wp ? `url("${wp.value}")` : "none";
    const scale = (prefs.wpScale ?? 100) / 100;
    layer.style.backgroundImage = bg;
    layer.style.backgroundPosition = `${prefs.wpPosX ?? 50}% ${prefs.wpPosY ?? 50}%`;
    layer.style.transform = `scale(${scale})`;
    layer.style.filter = `blur(${prefs.wpBlur || 0}px)`;
    layer.classList.add("is-on");
    if (prev) prev.classList.remove("is-on");
    wallFront = next;
    if (wp) {
      const applyTone = (tone) => { document.documentElement.dataset.wall = tone; };
      if (wp.tone) applyTone(wp.tone);
      else detectTone(wp.value).then(applyTone);
    }
  }

  function paintLockWallpaper(wp, prefs) {
    const wall = $("#lock-wall");
    if (!wall) return;
    if (!wp) return;
    wall.style.backgroundImage = `url("${wp.value}")`;
    wall.style.backgroundPosition = `${prefs.lockPosX ?? 50}% ${prefs.lockPosY ?? 50}%`;
    wall.style.transform = `scale(${(prefs.lockScale ?? 100) / 100})`;
    wall.style.filter = `blur(${prefs.lockBlur || 0}px)`;
    const shade = $("#lock .lock-shade");
    if (shade) {
      const d = prefs.lockDim || 0;
      shade.style.background = `linear-gradient(180deg, rgba(16,9,20,${0.3 + d / 140}) 0%, rgba(16,9,20,${0.05 + d / 260}) 36%, rgba(14,8,18,${0.48 + d / 110}) 100%)`;
    }
  }

  function paintMobileWallpaper(wp, prefs, lockWp) {
    const wall = $("#m-wall");
    if (wall && wp) {
      wall.style.backgroundImage = `url("${wp.value}")`;
      wall.style.backgroundPosition = `${prefs.wpPosX ?? 50}% ${prefs.wpPosY ?? 50}%`;
      wall.style.transform = `scale(${(prefs.wpScale ?? 100) / 100})`;
      wall.style.filter = `blur(${Math.min(prefs.wpBlur || 0, 12)}px)`;
    }
    const lockWall = $("#m-lock-wall");
    if (lockWall && lockWp) {
      lockWall.style.backgroundImage = `url("${lockWp.value}")`;
      lockWall.style.backgroundPosition = `${prefs.lockPosX ?? 50}% ${prefs.lockPosY ?? 50}%`;
      lockWall.style.transform = `scale(${(prefs.lockScale ?? 100) / 100})`;
      lockWall.style.filter = `blur(${Math.min(prefs.lockBlur || 0, 12)}px)`;
      const shade = $("#m-lock .m-lock-shade");
      if (shade) {
        const d = prefs.lockDim || 0;
        shade.style.background = `linear-gradient(180deg, rgba(16,9,20,${0.3 + d / 140}) 0%, rgba(16,9,20,${0.08 + d / 260}) 40%, rgba(14,8,18,${0.46 + d / 110}) 100%)`;
      }
    }
  }

  function applyPreferences() {
    const prefs = ShritiStore.getPrefs();
    const root = document.documentElement;
    root.setAttribute("data-theme", prefs.theme);
    root.setAttribute("data-accent", prefs.accent);
    root.setAttribute("data-motion", prefs.reducedMotion ? "reduced" : "full");
    document.body.classList.toggle("reduced-motion", !!prefs.reducedMotion);

    const wp = wallpaperById(prefs.wallpaper);
    const lockWp = wallpaperById(prefs.lockWallpaper) || wp;
    paintDesktopWallpaper(wp, prefs);
    paintLockWallpaper(lockWp, prefs);
    paintMobileWallpaper(wp, prefs, lockWp);

    const veil = $("#wall-veil");
    if (veil) veil.style.opacity = String((prefs.wpDim || 0) / 100);
    setBrightness(prefs.brightness ?? 100);

    const widgets = $("#widgets");
    if (widgets) widgets.classList.toggle("hidden", !prefs.showWidgets);
    const dock = $("#dock");
    if (dock) dock.style.setProperty("--dock-size", (prefs.dockSize || 52) + "px");
    document.querySelectorAll(".dock-item").forEach((el) => {
      el.style.width = (prefs.dockSize || 52) + "px";
      el.style.height = (prefs.dockSize || 52) + "px";
    });
    audio.volume = prefs.volume ?? 0.6;
    syncMusic();
  }

  let dimEl = null;
  function setBrightness(value) {
    const prefs = ShritiStore.getPrefs();
    ShritiStore.savePrefs({ ...prefs, brightness: value });
    if (!dimEl) {
      dimEl = document.createElement("div");
      dimEl.id = "screen-dim";
      dimEl.style.cssText = "position:fixed;inset:0;background:#050308;pointer-events:none;z-index:4600;transition:opacity .2s ease;";
      document.body.appendChild(dimEl);
    }
    dimEl.style.opacity = String(Math.max(0, (100 - value) / 150));
    const br = $("#cc-bright");
    if (br) br.value = String(value);
    const st = $("#set-bright");
    if (st) st.value = String(value);
  }

  async function importWallpaper(file, target = "desktop") {
    if (!file) return false;
    if (!window.ShritiAdmin || !window.ShritiAdmin.importWallpaper) {
      notify("Wallpaper", "Studio is not available in this edition, so the file cannot be copied into the project.");
      return false;
    }
    notify("Wallpaper", "Copying " + file.name + " into the project…");
    try {
      const result = await window.ShritiAdmin.importWallpaper(file);
      if (!result || !result.ok) {
        notify("Wallpaper", result && result.message ? result.message : "Import failed. Connect the project folder in Studio first.");
        return false;
      }
      const prefs = {};
      if (target === "lock") prefs.lockWallpaper = result.id;
      else prefs.wallpaper = result.id;
      ShritiStore.setPrefs(prefs);
      applyPreferences();
      notify("Wallpaper applied", result.path + " saved in the project. Press Save in Studio to make it permanent.");
      return true;
    } catch (err) {
      notify("Wallpaper", "Import failed: " + err.message);
      return false;
    }
  }

  /* ── Clock, date, greeting ──────────────────────────────── */
  const VIBES = [
    "Nothing on the schedule. Suspicious.",
    "Today's forecast: bright, with a chance of ignoring it.",
    "One small thing at a time. That is the whole trick.",
    "Your tabs are still open. They can wait.",
    "Mood: expensive but approachable.",
    "A good day to be unreachable for twenty minutes."
  ];

  function timeParts() {
    const now = new Date();
    const prefs = ShritiStore.getPrefs();
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: !prefs.clock24 });
    const compact = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: !prefs.clock24 });
    const date = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
    const shortDate = now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
    return { now, time, compact, date, shortDate };
  }

  function greetingWord(now) {
    const h = now.getHours();
    if (h < 5) return "Still awake";
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    if (h < 22) return "Good evening";
    return "Late, but acceptable";
  }

  function updateClocks() {
    const { now, time, date, shortDate } = timeParts();
    const c = ShritiStore.getContent();
    ["#mb-time", "#m-status-time", "#lock-time", "#ml-time", "#mwc-time"].forEach((sel) => {
      const el = $(sel);
      if (el) el.textContent = time;
    });
    const mbDate = $("#mb-date");
    if (mbDate) mbDate.textContent = shortDate;
    ["#lock-date"].forEach((sel) => { const el = $(sel); if (el) el.textContent = date; });
    const mlDate = $("#ml-date");
    if (mlDate) mlDate.textContent = date;
    const mwcDate = $("#mwc-date");
    if (mwcDate) mwcDate.textContent = date;
    const kicker = $("#greet-kicker");
    if (kicker) kicker.textContent = greetingWord(now) + (c.meta.ownerName ? "," : "");
    const wc = $("#mwc-line");
    if (wc) wc.textContent = VIBES[now.getDate() % VIBES.length];
    updateIsland();
  }

  /* ── Boot ───────────────────────────────────────────────── */
  function runBoot(quick = false) {
    booted = false;
    const boot = $("#boot");
    if (!boot) return;
    boot.classList.remove("hidden", "is-done");
    const fill = $("#boot-fill");
    const status = $("#boot-status");
    const messages = ShritiStore.getContent().bootMessages || ["Starting…"];
    let step = 0;
    const total = quick ? 2 : messages.length;
    const delay = quick ? 320 : 400;
    if (fill) fill.style.width = "0%";

    const timer = setInterval(() => {
      if (step >= total) { clearInterval(timer); finishBoot(); return; }
      if (status) status.textContent = messages[step % messages.length];
      if (fill) fill.style.width = Math.round(((step + 1) / total) * 100) + "%";
      step++;
    }, delay);

    const skip = $("#boot-skip");
    if (skip) skip.onclick = () => { clearInterval(timer); finishBoot(); };
    const anyKey = () => { if (!booted) { clearInterval(timer); finishBoot(); } };
    window.addEventListener("keydown", anyKey, { once: true });
    boot.addEventListener("click", anyKey, { once: true });
  }

  function finishBoot() {
    if (booted) return;
    booted = true;
    const boot = $("#boot");
    if (boot) {
      boot.classList.add("is-done");
      setTimeout(() => boot.classList.add("hidden"), 750);
    }
    showLock();
    if (!ShritiStore.getPrefs().seenIntro) {
      setTimeout(() => notify("Welcome", "ShritiOS 3.0 is yours. Open Letters first, then the wallpapers.", "about"), 2600);
      ShritiStore.setPrefs({ seenIntro: true });
    }
  }

  /* ── Lock screen ────────────────────────────────────────── */
  function showLock() {
    const lock = $("#lock");
    if (!lock) return;
    const c = ShritiStore.getContent();
    lock.classList.remove("hidden", "is-unlocked");
    const ml = $("#m-lock");
    if (ml) ml.classList.remove("is-open");
    const name = $("#lock-name");
    if (name) name.textContent = c.meta.ownerName;
    const av = $("#lock-avatar");
    if (av) av.innerHTML = c.meta.avatarUrl ? `<img src="${esc(c.meta.avatarUrl)}" alt="">` : esc((c.meta.ownerName || "S").slice(0, 1));
    const line = $("#lock .lock-line");
    if (line) line.textContent = c.meta.lockLine || "";
    updateClocks();
    renderLockNote();
    $("#shell").setAttribute("aria-hidden", "true");
    $("#mobile").setAttribute("aria-hidden", "true");
    $("#mobile").classList.remove("is-unlocked");
  }

  function renderLockNote() {
    const el = $("#lock-note");
    if (!el) return;
    const n = notifications[0];
    el.innerHTML = n ? `<div><b>${esc(n.title)}</b><span>${esc(n.body)}</span></div>` : "";
    const ml = $("#ml-notifs");
    if (ml) {
      ml.innerHTML = notifications.slice(0, 3).map((x) => `
        <div class="ml-notif">
          <span class="mn-ic">✦</span>
          <div><div class="mn-t">${esc(x.title)}</div><div class="mn-b">${esc(x.body)}</div></div>
          ${notifications.length > 3 ? `<span class="mn-more">+${notifications.length - 3}</span>` : ""}
        </div>`).join("");
    }
  }

  function unlock() {
    const lock = $("#lock");
    if (!lock || lock.classList.contains("is-unlocked")) return;
    lock.classList.add("is-unlocked");
    $("#shell").removeAttribute("aria-hidden");
    $("#mobile").setAttribute("aria-hidden", "false");
    $("#mobile").classList.add("is-unlocked");
    $("#m-lock").classList.add("is-open");
    chime(620);
    setTimeout(() => lock.classList.add("hidden"), 720);
  }

  function lockNow() {
    if (isMobile()) {
      closeMobileApp();
      $("#mobile").classList.remove("is-unlocked");
      $("#m-lock").classList.remove("is-open");
      updateClocks();
      return;
    }
    closeAllOverlays();
    showLock();
  }

  /* ── Notifications ──────────────────────────────────────── */
  function notify(title, body, appId = "island") {
    const item = {
      id: "n_" + Date.now() + Math.random().toString(16).slice(2, 6),
      app: appId === "island" ? "ShritiOS" : appId,
      title, body,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    notifications.unshift(item);
    if (notifications.length > 30) notifications.pop();
    renderNotifications();
    toast(item);
    islandPulse(item);
    renderLockNote();
  }

  function renderNotifications() {
    const badge = $("#mb-badge");
    if (badge) {
      badge.textContent = String(notifications.length);
      badge.classList.toggle("hidden", notifications.length === 0);
    }
    const sub = $("#np-sub");
    if (sub) sub.textContent = notifications.length ? notifications.length + " waiting" : "All quiet";
    const text = $("#greet-notif-text");
    if (text) text.textContent = notifications.length ? notifications.length + " new notification" + (notifications.length === 1 ? "" : "s") : "No new notifications";
    const list = $("#np-list");
    if (!list) return;
    list.innerHTML = notifications.length
      ? notifications.map((n) => `
        <article class="notif">
          <div class="nt-app">${esc(n.app)}</div>
          <div class="nt-title">${esc(n.title)}</div>
          <div class="nt-body">${esc(n.body)}</div>
          <div class="nt-time">${esc(n.time)}</div>
          <button class="nt-x" data-dismiss="${esc(n.id)}" aria-label="Dismiss">✕</button>
        </article>`).join("")
      : `<div class="np-empty">Nothing new. Enjoy the quiet.</div>`;
    $$("[data-dismiss]", list).forEach((b) => b.onclick = () => {
      notifications = notifications.filter((n) => n.id !== b.dataset.dismiss);
      renderNotifications();
      renderLockNote();
    });
  }

  function toast(item) {
    const stack = $("#toasts");
    if (!stack) return;
    const prefs = ShritiStore.getPrefs();
    if (prefs.focus) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span class="t-ic">✦</span><div style="min-width:0"><div class="t-title">${esc(item.title)}</div><div class="t-body">${esc(item.body)}</div></div>`;
    el.addEventListener("click", () => { closeToast(el); $("#notif-panel").hidden = false; openOverlay("notifs"); });
    stack.appendChild(el);
    setTimeout(() => closeToast(el), 5200);
  }
  function closeToast(el) {
    if (!el || !el.parentNode) return;
    el.classList.add("is-out");
    setTimeout(() => el.remove(), 320);
  }

  /* ── Dynamic island ─────────────────────────────────────── */
  function islandPulse(item) {
    const island = $("#island");
    if (!island || isMobile()) return;
    clearTimeout(islandTimer);
    const previous = island.dataset.mode;
    island.dataset.mode = "note";
    island.innerHTML = `<span class="island-note"><span class="in-ic">✦</span><span class="il-t">${esc(item.title)}</span></span>`;
    islandTimer = setTimeout(() => {
      island.dataset.mode = previous || "idle";
      updateIsland();
    }, 3600);
  }

  function updateIsland() {
    const island = $("#island");
    if (!island || isMobile()) return;
    if (island.dataset.mode === "note") return;
    if (island.classList.contains("is-expanded")) { drawIslandExpanded(); return; }
    const list = tracks();
    const t = list[trackIdx];
    if (playing && t) {
      island.innerHTML = `<span class="island-live"><span class="il-wave"><i></i><i></i><i></i><i></i></span><span class="il-t">${esc(t.title)}</span></span>`;
    } else {
      island.innerHTML = `<span class="island-idle"><span class="island-dot"></span><span class="island-word">ShritiOS</span></span>`;
    }
  }

  function drawIslandExpanded() {
    const island = $("#island");
    const list = tracks();
    const t = list[trackIdx] || { title: "Nothing playing", artist: "ShritiOS" };
    const dur = Number.isFinite(audio.duration) && audio.duration ? audio.duration : 0;
    const pct = dur ? ((audio.currentTime || 0) / dur) * 100 : 0;
    island.innerHTML = `
      <div class="island-card">
        <div class="island-row">
          <div style="min-width:0"><div class="island-eyebrow">${playing ? "Now playing" : "Paused"}</div><div class="island-name">${esc(t.title)}</div><div class="island-artist">${esc(t.artist)}</div></div>
          <div class="island-controls">
            <button class="island-btn" data-isl="prev" aria-label="Previous">${ShritiIcons.glyph("prev", 11)}</button>
            <button class="island-btn main" data-isl="play" aria-label="Play or pause">${ShritiIcons.glyph(playing ? "pause" : "play", 12)}</button>
            <button class="island-btn" data-isl="next" aria-label="Next">${ShritiIcons.glyph("next", 11)}</button>
          </div>
        </div>
        <div class="island-bar"><span style="width:${pct}%"></span></div>
      </div>`;
    $$("[data-isl]", island).forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      const action = b.dataset.isl;
      if (action === "play") togglePlay();
      if (action === "prev") loadTrack(trackIdx - 1, true);
      if (action === "next") loadTrack(trackIdx + 1, true);
    });
  }

  /* ── Windows ────────────────────────────────────────────── */
  const DEFAULT_SIZE = {
    about: [860, 600], photos: [880, 620], videos: [900, 600], music: [820, 560],
    messages: [560, 620], files: [840, 580], arcade: [860, 640], notes: [820, 600],
    shritinet: [880, 620], appstore: [840, 600], settings: [860, 620], recycle: [620, 480],
    letters: [880, 620], moodjar: [520, 560], sketchpad: [820, 600], mystery: [520, 540]
  };

  function appMeta(id) {
    const extras = ShritiStore.getContent().appStoreExtra || [];
    return ShritiApps.META.find((a) => a.id === id) || extras.find((a) => a.id === id) || null;
  }

  function allApps() {
    const prefs = ShritiStore.getPrefs();
    const extras = (ShritiStore.getContent().appStoreExtra || []).filter((a) => prefs.installedExtras.includes(a.id));
    const base = ShritiApps.META.filter((a) => !["letters", "moodjar", "sketchpad", "mystery"].includes(a.id) || prefs.installedExtras.includes(a.id));
    return [...base, ...extras.filter((e) => !ShritiApps.META.some((m) => m.id === e.id))];
  }

  function savedGeometry(id) {
    try {
      const all = JSON.parse(localStorage.getItem("shritios_geometry_v3") || "{}");
      return all[id] || null;
    } catch { return null; }
  }
  function saveGeometry(id, rect) {
    try {
      const all = JSON.parse(localStorage.getItem("shritios_geometry_v3") || "{}");
      all[id] = rect;
      localStorage.setItem("shritios_geometry_v3", JSON.stringify(all));
    } catch {}
  }

  function openApp(id, params = {}) {
    if (isMobile()) return openMobileApp(id, params);
    const meta = appMeta(id);
    if (!meta) return;
    click(480);
    const existing = wins.get(id);
    if (existing) {
      if (existing.el.classList.contains("is-minimised")) restoreWindow(id);
      focusWindow(id);
      if (params && Object.keys(params).length) {
        ShritiApps.render(id, existing.el.querySelector(".win-body"), params);
      }
      return;
    }

    const [defW, defH] = DEFAULT_SIZE[id] || [760, 560];
    const maxW = window.innerWidth - 60;
    const maxH = window.innerHeight - 120;
    const width = Math.min(defW, maxW);
    const height = Math.min(defH, maxH);
    const saved = savedGeometry(id);
    const left = saved ? Math.min(Math.max(8, saved.left), Math.max(8, window.innerWidth - 140)) : Math.max(24, Math.round((window.innerWidth - width) / 2) + 30);
    const top = saved ? Math.min(Math.max(36, saved.top), Math.max(36, window.innerHeight - 100)) : Math.max(52, Math.round((window.innerHeight - height) / 2) - 26);

    const el = document.createElement("section");
    el.className = "win";
    el.dataset.app = id;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", meta.name);
    el.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;`;
    el.innerHTML = `
      <div class="win-chrome">
        <div class="win-lights">
          <button class="win-light win-close" aria-label="Close ${esc(meta.name)}">${ShritiIcons.glyph("close", 6)}</button>
          <button class="win-light win-min" aria-label="Minimise">${ShritiIcons.glyph("close", 6)}</button>
          <button class="win-light win-max" aria-label="Maximise">${ShritiIcons.glyph("plus", 6)}</button>
        </div>
        <div class="win-title"><span class="wt-ic">${ShritiIcons.get(meta.id)}</span><span>${esc(meta.name)}</span></div>
      </div>
      <div class="win-body"></div>
      <div class="win-resize nw"></div><div class="win-resize ne"></div><div class="win-resize sw"></div>
      <div class="win-resize e"></div><div class="win-resize s"></div><div class="win-resize se"></div>`;

    $("#windows").appendChild(el);
    const record = { el, id, meta, max: false, prev: null };
    wins.set(id, record);
    ShritiApps.render(id, el.querySelector(".win-body"), params);
    decorateRanges(el);

    el.querySelector(".win-close").onclick = (e) => { e.stopPropagation(); closeWindow(id); };
    el.querySelector(".win-min").onclick = (e) => { e.stopPropagation(); minimiseWindow(id); };
    el.querySelector(".win-max").onclick = (e) => { e.stopPropagation(); toggleMaximise(id); };
    el.addEventListener("pointerdown", () => focusWindow(id), true);
    el.querySelector(".win-chrome").addEventListener("dblclick", (e) => {
      if (e.target.closest(".win-light")) return;
      toggleMaximise(id);
    });
    makeDraggable(record);
    $$(".win-resize", el).forEach((handle) => makeResizable(record, handle));
    focusWindow(id);
    animateFromDock(el, id);
    renderDock();
  }

  function animateFromDock(el, id) {
    if (reduceMotion()) return;
    const dockBtn = $(`.dock-item[data-app="${id}"]`);
    const dockRect = dockBtn ? dockBtn.getBoundingClientRect() : null;
    const r = el.getBoundingClientRect();
    if (!dockRect) {
      el.animate([{ opacity: 0, transform: "translateY(14px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.16,1,.3,1)" });
      return;
    }
    const dx = dockRect.left + dockRect.width / 2 - (r.left + r.width / 2);
    const dy = dockRect.top + dockRect.height / 2 - (r.top + r.height / 2);
    const s = Math.max(0.08, dockRect.width / r.width);
    el.style.willChange = "transform, opacity";
    const anim = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.15 },
        { transform: "none", opacity: 1 }
      ],
      { duration: 440, easing: "cubic-bezier(.22,1.02,.36,1)" }
    );
    anim.onfinish = () => { el.style.willChange = ""; };
  }

  function animateToDock(el, id, onDone) {
    if (reduceMotion()) { onDone(); return; }
    const dockBtn = $(`.dock-item[data-app="${id}"]`);
    const r = el.getBoundingClientRect();
    const dockRect = dockBtn ? dockBtn.getBoundingClientRect() : null;
    el.style.pointerEvents = "none";
    if (!dockRect) {
      const anim = el.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.96)" }], { duration: 180, easing: "ease" });
      anim.onfinish = onDone;
      return;
    }
    const dx = dockRect.left + dockRect.width / 2 - (r.left + r.width / 2);
    const dy = dockRect.top + dockRect.height / 2 - (r.top + r.height / 2);
    const s = Math.max(0.06, dockRect.width / r.width);
    el.style.willChange = "transform, opacity";
    const anim = el.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 }
      ],
      { duration: 300, easing: "cubic-bezier(.4,0,.7,.4)" }
    );
    anim.onfinish = () => { el.style.willChange = ""; onDone(); };
  }

  function focusWindow(id) {
    const w = wins.get(id);
    if (!w) return;
    wins.forEach((other) => other.el.classList.remove("is-focused"));
    w.el.classList.add("is-focused");
    w.el.style.zIndex = String(++zTop);
    activeId = id;
    const label = $("#mb-app");
    if (label) label.textContent = w.meta.name;
    if (isMobile()) return;
  }

  function closeWindow(id) {
    const w = wins.get(id);
    if (!w) return;
    click(320);
    const finish = () => {
      if (w.el.querySelector(".win-body").__cleanup) try { w.el.querySelector(".win-body").__cleanup(); } catch {}
      w.el.remove();
      wins.delete(id);
      if (activeId === id) {
        activeId = null;
        const last = [...wins.values()].pop();
        if (last) focusWindow(last.id); else { const l = $("#mb-app"); if (l) l.textContent = "Desktop"; }
      }
      renderDock();
    };
    animateToDock(w.el, id, finish);
  }

  function minimiseWindow(id) {
    const w = wins.get(id);
    if (!w) return;
    animateToDock(w.el, id, () => {
      w.el.classList.add("is-minimised");
      w.el.style.pointerEvents = "";
      if (activeId === id) activeId = null;
      renderDock();
    });
  }

  function restoreWindow(id) {
    const w = wins.get(id);
    if (!w) return;
    w.el.classList.remove("is-minimised");
    focusWindow(id);
    if (reduceMotion()) return;
    const dockBtn = $(`.dock-item[data-app="${id}"]`);
    const r = w.el.getBoundingClientRect();
    if (dockBtn) {
      const d = dockBtn.getBoundingClientRect();
      const dx = d.left + d.width / 2 - (r.left + r.width / 2);
      const dy = d.top + d.height / 2 - (r.top + r.height / 2);
      const s = Math.max(0.08, d.width / r.width);
      w.el.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.2 },
        { transform: "none", opacity: 1 }
      ], { duration: 380, easing: "cubic-bezier(.22,1.02,.36,1)" });
    }
  }

  function toggleMaximise(id) {
    const w = wins.get(id);
    if (!w) return;
    if (w.max) {
      const p = w.prev || { left: 90, top: 60, width: 760, height: 540 };
      w.el.style.left = p.left + "px";
      w.el.style.top = p.top + "px";
      w.el.style.width = p.width + "px";
      w.el.style.height = p.height + "px";
      w.el.classList.remove("is-maximised");
      w.max = false;
    } else {
      w.prev = { left: w.el.offsetLeft, top: w.el.offsetTop, width: w.el.offsetWidth, height: w.el.offsetHeight };
      w.el.classList.add("is-maximised");
      w.el.style.left = "12px";
      w.el.style.top = "46px";
      w.el.style.width = (window.innerWidth - 24) + "px";
      w.el.style.height = (window.innerHeight - 46 - 90) + "px";
      w.max = true;
    }
    saveGeometry(id, { left: w.el.offsetLeft, top: w.el.offsetTop });
  }

  function makeDraggable(record) {
    const { el } = record;
    const handle = el.querySelector(".win-chrome");
    let start = null, raf = 0, lastEv = null;

    const place = (clientX, clientY) => ({
      left: Math.min(window.innerWidth - 120, Math.max(-el.offsetWidth + 140, start.left + clientX - start.x)),
      top: Math.min(window.innerHeight - 90, Math.max(36, start.top + clientY - start.y))
    });

    handle.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".win-light")) return;
      if (record.max) return;
      handle.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, left: el.offsetLeft, top: el.offsetTop };
      el.style.transform = "";
      el.classList.add("is-dragging");
      document.body.classList.add("is-moving");
    });

    handle.addEventListener("pointermove", (e) => {
      if (!start) return;
      lastEv = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!start || !lastEv) return;
        // move with a transform so the window never triggers layout on the way
        const p = place(lastEv.clientX, lastEv.clientY);
        el.style.transform = `translate3d(${p.left - start.left}px, ${p.top - start.top}px, 0)`;
        const target = snapTarget(lastEv.clientX, lastEv.clientY);
        if (target) showSnap(target); else hideSnap();
      });
    });

    const finish = (e) => {
      if (!start) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      const p = place(e ? e.clientX : start.x, e ? e.clientY : start.y);
      const snap = e ? snapTarget(e.clientX, e.clientY) : null;
      el.style.transform = "";
      el.style.left = p.left + "px";
      el.style.top = p.top + "px";
      el.classList.remove("is-dragging");
      document.body.classList.remove("is-moving");
      start = null; lastEv = null;
      hideSnap();
      if (snap) applySnap(record, snap);
      saveGeometry(record.id, { left: el.offsetLeft, top: el.offsetTop });
    };
    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel", () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      el.style.transform = "";
      el.classList.remove("is-dragging");
      document.body.classList.remove("is-moving");
      start = null; hideSnap();
    });
  }

  function snapTarget(x, y) {
    const area = $("#desktop").getBoundingClientRect();
    if (y - area.top < 8) return "max";
    if (x - area.left < 12) return "left";
    if (area.right - x < 12) return "right";
    return null;
  }

  function showSnap(kind) {
    const hint = $("#snap-hint");
    if (!hint) return;
    const area = $("#desktop").getBoundingClientRect();
    const top = 8;
    const bottom = area.height - 96;
    const w = window.innerWidth;
    if (kind === "max") hint.style.cssText = `left:8px;top:8px;width:${w - 16}px;height:${area.height - 84}px`;
    if (kind === "left") hint.style.cssText = `left:8px;top:8px;width:${w / 2 - 12}px;height:${area.height - 84}px`;
    if (kind === "right") hint.style.cssText = `left:${w / 2 + 4}px;top:8px;width:${w / 2 - 12}px;height:${area.height - 84}px`;
    void top; void bottom;
    hint.classList.add("is-on");
  }
  function hideSnap() {
    const hint = $("#snap-hint");
    if (hint) hint.classList.remove("is-on");
  }

  function applySnap(record, kind) {
    const { el } = record;
    const area = $("#desktop").getBoundingClientRect();
    if (kind === "max") { if (!record.max) toggleMaximise(record.id); return; }
    if (record.max) toggleMaximise(record.id);
    const w = window.innerWidth / 2;
    el.classList.remove("is-maximised");
    record.max = false;
    el.style.width = (w - 16) + "px";
    el.style.top = "46px";
    el.style.height = (area.height - 92) + "px";
    el.style.left = (kind === "left" ? 8 : w + 8) + "px";
    saveGeometry(record.id, { left: el.offsetLeft, top: el.offsetTop });
  }

  function makeResizable(record, handle) {
    const { el } = record;
    handle.addEventListener("pointerdown", (e) => {
      if (record.max) return;
      e.stopPropagation();
      handle.setPointerCapture(e.pointerId);
      const start = { x: e.clientX, y: e.clientY, w: el.offsetWidth, h: el.offsetHeight, left: el.offsetLeft, top: el.offsetTop };
      const dir = [...handle.classList].find((c) => c !== "win-resize");
      document.body.classList.add("is-moving");
      let raf = 0, lastEv = null;
      const apply = (ev) => {
        const dx = ev.clientX - start.x;
        const dy = ev.clientY - start.y;
        if (dir.includes("e")) el.style.width = Math.max(360, start.w + dx) + "px";
        if (dir.includes("s")) el.style.height = Math.max(260, start.h + dy) + "px";
        if (dir.includes("w")) {
          const nw = Math.max(360, start.w - dx);
          el.style.width = nw + "px";
          el.style.left = (start.left + (start.w - nw)) + "px";
        }
        if (dir.includes("n")) {
          const nh = Math.max(260, start.h - dy);
          el.style.height = nh + "px";
          el.style.top = (start.top + (start.h - nh)) + "px";
        }
      };
      const move = (ev) => {
        lastEv = ev;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (lastEv) apply(lastEv);
        });
      };
      const up = () => {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (lastEv) apply(lastEv);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        document.body.classList.remove("is-moving");
        saveGeometry(record.id, { left: el.offsetLeft, top: el.offsetTop });
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
  }

  /* ── Mobile app view ────────────────────────────────────── */
  function openMobileApp(id, params = {}) {
    const meta = appMeta(id);
    if (!meta) return;
    closeSheets();
    const view = $("#m-app");
    const title = $("#m-app-title");
    const body = $("#m-app-body");
    if (title) title.innerHTML = `<span style="width:20px;height:20px;display:inline-block">${ShritiIcons.get(id)}</span><span>${esc(meta.name)}</span>`;
    if (body && body.__cleanup) { try { body.__cleanup(); } catch {} }
    if (body) ShritiApps.render(id, body, params);
    if (view) view.classList.add("is-open");
    $("#mobile").classList.add("has-app");
    mobileApp = id;
    click(520);
  }

  function closeMobileApp() {
    const view = $("#m-app");
    if (view) view.classList.remove("is-open");
    $("#mobile").classList.remove("has-app");
    const body = $("#m-app-body");
    if (body && typeof body.__cleanup === "function") { try { body.__cleanup(); } catch {} body.__cleanup = null; }
    mobileApp = null;
  }

  /* ── Surfaces: dock, shortcuts, widgets ─────────────────── */
  function renderDock() {
    const dock = $("#dock");
    if (!dock) return;
    const apps = allApps();
    const prefs = ShritiStore.getPrefs();
    const size = prefs.dockSize || 52;
    const primary = apps.filter((a) => !["recycle", "appstore"].includes(a.id));
    const secondary = apps.filter((a) => ["appstore", "recycle"].includes(a.id));
    const item = (a) => `
      <button class="dock-item ${wins.has(a.id) ? "is-running" : ""}" data-app="${a.id}" style="width:${size}px;height:${size}px" aria-label="${esc(a.name)}">
        ${ShritiIcons.get(a.id)}<span class="dock-run"></span>
      </button>`;
    dock.innerHTML = primary.map(item).join("") + `<span class="dock-sep" aria-hidden="true"></span>` + secondary.map(item).join("");
    $$(".dock-item", dock).forEach((btn) => {
      btn.addEventListener("click", () => openApp(btn.dataset.app));
      btn.addEventListener("pointerenter", () => showDockTip(btn));
      btn.addEventListener("pointerleave", hideDockTip);
      btn.addEventListener("focus", () => showDockTip(btn));
      btn.addEventListener("blur", hideDockTip);
    });
    if (prefs.dockMagnify && !reduceMotion()) attachMagnify(dock);
  }

  let magnifyAttached = false;
  function attachMagnify(dock) {
    if (magnifyAttached) return;
    magnifyAttached = true;
    let centers = [];
    let raf = 0;
    let evt = null;
    const items = () => $$(".dock-item", dock);
    const measure = () => {
      centers = items().map((item) => {
        const r = item.getBoundingClientRect();
        return r.left + r.width / 2;
      });
    };
    dock.addEventListener("pointerenter", measure);
    dock.addEventListener("pointermove", (e) => {
      const prefs = ShritiStore.getPrefs();
      if (!prefs.dockMagnify || reduceMotion() || isMobile()) return;
      if (!centers.length) measure();
      evt = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!evt) return;
        items().forEach((item, i) => {
          const cx = centers[i];
          if (cx == null) return;
          const scale = Math.max(1, 1.32 - Math.abs(evt.clientX - cx) / 210);
          item.style.transform = scale > 1.002 ? `translateY(${-(scale - 1) * 16}px) scale(${scale.toFixed(3)})` : "";
        });
      });
    });
    dock.addEventListener("pointerleave", () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      items().forEach((item) => { item.style.transform = ""; });
    });
    window.addEventListener("resize", measure, { passive: true });
  }

  function showDockTip(btn) {
    const tip = $("#dock-tip");
    if (!tip) return;
    const meta = appMeta(btn.dataset.app);
    if (!meta) return;
    tip.textContent = meta.name;
    tip.classList.remove("hidden");
  }
  function hideDockTip() {
    const tip = $("#dock-tip");
    if (tip) tip.classList.add("hidden");
  }

  function renderShortcuts() {
    const el = $("#shortcuts");
    if (!el) return;
    const ids = desktopShortcuts.filter((id) => appMeta(id));
    el.innerHTML = ids.map((id) => {
      const meta = appMeta(id);
      return `<button class="shortcut" data-app="${id}">
        <span class="sc-ic">${ShritiIcons.get(id)}</span>
        <span class="sc-l">${esc(meta.name)}</span>
      </button>`;
    }).join("");
    $$(".shortcut", el).forEach((b) => b.addEventListener("click", () => openApp(b.dataset.app)));
  }

  function renderWidgets() {
    const c = ShritiStore.getContent();
    const greetName = $("#greet-name");
    if (greetName) greetName.textContent = c.meta.ownerName;
    const line = $("#greet-line");
    if (line) {
      const h = new Date().getHours();
      const pool = h >= 23 || h < 5 ? ["Nothing good happens after 2am. You will do it anyway.", "The night is quiet. So is the inbox. Suspicious.", "Sleep is a feature, not a bug."] : VIBES;
      line.textContent = pool[new Date().getDate() % pool.length];
    }
    const vibe = $("#vibe-text");
    if (vibe) vibe.textContent = VIBES[Math.floor(Math.random() * VIBES.length)];
    const foot = $("#desk-foot");
    if (foot) foot.innerHTML = `<span>${esc(c.meta.osName)} ${esc(c.meta.version)} · ${esc(c.meta.edition)}</span><span>Built by ${esc(c.meta.creatorName)}</span>`;

    const photos = c.photos.filter((p) => p.src);
    const shot = photos.length ? photos[Math.floor(Math.random() * photos.length)] : null;
    const img = $("#wg-photo-img");
    const wpNow = wallpaperById(ShritiStore.getPrefs().wallpaper);
    if (img) {
      if (shot) {
        img.style.backgroundImage = `url("${shot.src}")`;
        img.textContent = "";
      } else if (wpNow) {
        img.style.backgroundImage = `url("${wpNow.value}")`;
        img.style.backgroundSize = "cover";
        img.style.backgroundPosition = "center";
        img.textContent = "";
      } else {
        img.style.backgroundImage = "";
        img.textContent = "No photo yet";
      }
    }
    const cap = $("#wg-photo-cap");
    if (cap) cap.textContent = shot ? shot.caption : "Your first photo goes here";
    syncMusic();
    renderCalendar();
  }

  let calDate = new Date();
  function renderCalendar() {
    const grid = $("#cal-grid");
    const month = $("#cal-month");
    if (!grid || !month) return;
    const y = calDate.getFullYear();
    const m = calDate.getMonth();
    month.textContent = calDate.toLocaleDateString([], { month: "long", year: "numeric" });
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const today = new Date();
    const heads = ["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span class="cal-h">${d}</span>`).join("");
    const prevDays = new Date(y, m, 0).getDate();
    const blanks = Array.from({ length: first }, (_, i) => `<span class="cal-day is-other">${prevDays - first + i + 1}</span>`).join("");
    const cells = Array.from({ length: days }, (_, i) => {
      const d = i + 1;
      const isToday = d === today.getDate() && m === today.getMonth() && y === today.getFullYear();
      return `<span class="cal-day ${isToday ? "is-today" : ""}">${d}</span>`;
    }).join("");
    grid.innerHTML = heads + blanks + cells;
  }

  function renderSurfaces() {
    renderShortcuts();
    renderDock();
    renderWidgets();
    renderMobileShell();
    renderNotifications();
    decorateRanges();
  }

  function decorateRanges(root = document) {
    $$('input[type="range"]', root).forEach((input) => {
      const min = Number(input.min || 0);
      const max = Number(input.max || 100);
      const value = Number(input.value || 0);
      const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
      input.style.setProperty("--pct", pct.toFixed(1) + "%");
    });
  }

  /* ── Mobile springboard ─────────────────────────────────── */
  function renderMobileShell() {
    const apps = allApps();
    const first = apps.slice(0, 8);
    const rest = apps.slice(8);
    const cell = (a) => `
      <button class="m-app-btn" data-app="${a.id}">
        <span class="m-app-glyph">${ShritiIcons.get(a.id)}</span>
        <span class="m-app-label">${esc(a.name)}</span>
      </button>`;
    const g1 = $("#m-grid-1");
    if (g1) g1.innerHTML = first.map(cell).join("");
    const g2 = $("#m-grid-2");
    if (g2) g2.innerHTML = rest.map(cell).join("");
    const md = $("#m-dock");
    if (md) md.innerHTML = ["photos", "music", "messages", "letters"]
      .map((id) => apps.find((a) => a.id === id))
      .filter(Boolean)
      .map(cell)
      .join("");
    $$("#mobile [data-app]").forEach((b) => b.addEventListener("click", () => openMobileApp(b.dataset.app)));

    const dots = $("#m-dots");
    if (dots) dots.innerHTML = `<i class="is-on"></i><i></i>`;
    const pages = $("#m-pages");
    if (pages && !pages.dataset.boundScroll) {
      pages.dataset.boundScroll = "1";
      pages.addEventListener("scroll", () => {
        const idx = Math.round(pages.scrollLeft / Math.max(1, pages.clientWidth));
        $$("#m-dots i").forEach((d, i) => d.classList.toggle("is-on", i === idx));
      }, { passive: true });
    }

    const c = ShritiStore.getContent();
    const name = $("#ml-name");
    if (name) name.textContent = c.meta.ownerName;
    const av = $("#ml-avatar");
    if (av) av.innerHTML = c.meta.avatarUrl ? `<img src="${esc(c.meta.avatarUrl)}" alt="">` : esc((c.meta.ownerName || "S").slice(0, 1));
    const nt = $("#m-note-title");
    const nb = $("#m-note-body");
    const pinned = (c.notes || []).find((n) => n.pinned) || (c.notes || [])[0];
    if (nt) nt.textContent = pinned ? pinned.title : "No pinned note";
    if (nb) nb.textContent = pinned ? pinned.body : "Open Notes to make one.";
    const lt = $("#m-letter-text");
    if (lt) lt.textContent = (c.letters[0] && c.letters[0].title) || "A letter is waiting.";
  }

  /* ── Overlays ───────────────────────────────────────────── */
  const overlayIds = ["spotlight", "cc", "notif-panel", "power-menu", "ctx-menu", "overview"];

  function openOverlay(id) {
    overlayIds.forEach((other) => {
      if (other !== id) { const el = $("#" + other); if (el) el.hidden = true; }
    });
    const el = $("#" + id);
    if (el) el.hidden = false;
    const scrim = $("#scrim");
    if (scrim) scrim.hidden = ["cc", "notif-panel", "power-menu"].includes(id) ? true : false;
    if (id === "cc") { renderControlCentre(); decorateRanges($("#cc")); }
    if (id === "notifs") { $("#notif-panel").hidden = false; }
    if (id === "overview") renderOverview();
    if (id === "spotlight") {
      const input = $("#spot-input");
      if (input) { input.value = ""; setTimeout(() => input.focus(), 60); }
      renderSpotlight("");
    }
    decorateRanges(el);
  }

  function closeAllOverlays() {
    overlayIds.forEach((id) => { const el = $("#" + id); if (el) el.hidden = true; });
    const scrim = $("#scrim");
    if (scrim) scrim.hidden = true;
    const island = $("#island");
    if (island) island.classList.remove("is-expanded");
    updateIsland();
  }

  const isOverlayOpen = () => overlayIds.some((id) => { const el = $("#" + id); return el && !el.hidden; });

  /* ── Spotlight ──────────────────────────────────────────── */
  let spotHits = [];
  let spotIndex = 0;

  function spotlightIndex() {
    const c = ShritiStore.getContent();
    const hits = [];
    allApps().forEach((a) => hits.push({ type: "App", label: a.name, sub: a.tag || "Application", icon: a.id, act: () => openApp(a.id) }));
    c.files.forEach((f) => hits.push({ type: "File", label: f.name, sub: f.folder, icon: "files", act: () => openApp("files", { fileId: f.id }) }));
    c.notes.forEach((n) => hits.push({ type: "Note", label: n.title || "Untitled", sub: "Notes", icon: "notes", act: () => openApp("notes", { noteId: n.id }) }));
    c.letters.forEach((l, i) => hits.push({ type: "Letter", label: l.title, sub: l.date || "Letter", icon: "letters", act: () => openApp("letters", { index: i }) }));
    c.shritinet.forEach((s) => hits.push({ type: "ShritiNet", label: s.title, sub: s.url, icon: "shritinet", act: () => openApp("shritinet", { url: s.url }) }));
    c.music.forEach((m, i) => hits.push({ type: "Music", label: m.title, sub: m.artist, icon: "music", act: () => { loadTrack(i, true); openApp("music"); } }));
    c.wallpapers.forEach((w) => hits.push({ type: "Wallpaper", label: w.name, sub: "Set as desktop", icon: "settings", act: () => { ShritiStore.setPrefs({ wallpaper: w.id }); applyPreferences(); notify("Wallpaper", w.name + " applied to the desktop."); } }));
    return hits;
  }

  function renderSpotlight(query) {
    const results = $("#spot-results");
    if (!results) return;
    const q = query.trim().toLowerCase();
    const all = spotlightIndex();
    spotHits = (q ? all.filter((h) => (h.label + " " + h.sub + " " + h.type).toLowerCase().includes(q)) : all.filter((h) => h.type === "App")).slice(0, 9);
    spotIndex = 0;
    if (q === "shriti") notify("Found", ShritiStore.getContent().easterEggs.searchSecret);
    if (!spotHits.length) {
      results.innerHTML = `<div class="spot-empty">Nothing matches “${esc(query)}”. Try “wallpaper”, “letter”, or a track name.</div>`;
      return;
    }
    results.innerHTML = `<div class="spot-group eyebrow">${q ? "Results" : "Applications"}</div>` + spotHits.map((hit, i) => `
      <button class="spot-row ${i === 0 ? "is-active" : ""}" data-hit="${i}">
        <span class="sr-ic">${ShritiIcons.get(hit.icon)}</span>
        <span style="min-width:0"><span class="sr-t">${esc(hit.label)}</span><span class="sr-s">${esc(hit.type)} · ${esc(hit.sub)}</span></span>
      </button>`).join("");
    $$("[data-hit]", results).forEach((b) => b.onclick = () => runHit(Number(b.dataset.hit)));
  }

  function runHit(i) {
    const hit = spotHits[i];
    if (!hit) return;
    closeAllOverlays();
    hit.act();
  }

  /* ── Control centre ─────────────────────────────────────── */
  function renderControlCentre() {
    const hostEl = $("#cc-tiles");
    if (!hostEl) return;
    const prefs = ShritiStore.getPrefs();
    const tiles = [
      { id: "wifi", icon: "shritinet", t: "ShritiNet", s: prefs.wifi === false ? "Disconnected" : "Connected", on: prefs.wifi !== false },
      { id: "bluetooth", icon: "moodjar", t: "PiyuLink", s: prefs.bluetooth === false ? "Off" : "Nearby", on: prefs.bluetooth !== false },
      { id: "focus", icon: "sketchpad", t: "Focus", s: prefs.focus ? "On · quiet" : "Off", on: !!prefs.focus },
      { id: "theme", icon: "settings", t: "Dark mode", s: prefs.theme === "dark" ? "On" : "Off", on: prefs.theme === "dark" },
      { id: "sounds", icon: "music", t: "Sounds", s: prefs.sounds ? "On" : "Muted", on: !!prefs.sounds },
      { id: "magnify", icon: "arcade", t: "Dock size", s: prefs.dockMagnify ? "Magnifies" : "Fixed", on: !!prefs.dockMagnify }
    ];
    hostEl.innerHTML = tiles.map((t) => `
      <button class="cc-tile ${t.on ? "is-on" : ""}" data-tile="${t.id}">
        <span class="ct-ico">${ShritiIcons.glyph(t.icon === "shritinet" ? "sparkle" : t.icon === "moodjar" ? "heart" : t.icon === "sketchpad" ? "star" : t.icon === "settings" ? "gear" : t.icon === "music" ? "volume" : "sparkle", 15)}</span>
        <span><span class="ct-t">${t.t}</span><br><span class="ct-s">${t.s}</span></span>
      </button>`).join("");

    $$("[data-tile]", hostEl).forEach((b) => b.onclick = () => {
      const id = b.dataset.tile;
      if (id === "wifi") ShritiStore.setPrefs({ wifi: prefs.wifi === false });
      if (id === "bluetooth") ShritiStore.setPrefs({ bluetooth: prefs.bluetooth === false });
      if (id === "focus") ShritiStore.setPrefs({ focus: !prefs.focus });
      if (id === "theme") ShritiStore.setPrefs({ theme: prefs.theme === "dark" ? "light" : "dark" });
      if (id === "sounds") ShritiStore.setPrefs({ sounds: !prefs.sounds });
      if (id === "magnify") ShritiStore.setPrefs({ dockMagnify: !prefs.dockMagnify });
      applyPreferences();
      renderControlCentre();
      click(400);
    });

    const bright = $("#cc-bright");
    if (bright) { bright.value = String(prefs.brightness); bright.oninput = () => setBrightness(Number(bright.value)); }
    const vol = $("#cc-vol");
    if (vol) { vol.value = String(prefs.volume); vol.oninput = () => ShritiStore.setPrefs({ volume: Number(vol.value) }); }

    const sw = $("#cc-swatches");
    if (sw) {
      sw.innerHTML = [["rose", "#c9597f"], ["plum", "#8560b8"], ["champagne", "#b1864f"], ["mint", "#4f8f7a"], ["sky", "#4f7fa8"]]
        .map(([id, hex]) => `<button class="cc-swatch ${prefs.accent === id ? "is-active" : ""}" style="background:${hex}" data-acc="${id}" aria-label="${id}"></button>`).join("");
      $$("[data-acc]", sw).forEach((b) => b.onclick = () => { ShritiStore.setPrefs({ accent: b.dataset.acc }); applyPreferences(); renderControlCentre(); });
    }
    const walls = $("#cc-walls");
    if (walls) {
      const list = ShritiStore.getContent().wallpapers;
      walls.innerHTML = list.slice(0, 4).map((w) => `<button class="cc-wall ${prefs.wallpaper === w.id ? "is-active" : ""}" style="background-image:url('${esc(w.value)}')" data-wall="${esc(w.id)}" aria-label="${esc(w.name)}"></button>`).join("");
      $$("[data-wall]", walls).forEach((b) => b.onclick = () => {
        ShritiStore.setPrefs({ wallpaper: b.dataset.wall });
        applyPreferences();
        renderControlCentre();
      });
    }
    const note = $("#cc-appearance-note");
    if (note) note.textContent = prefs.theme === "dark" ? "Obsidian" : "Porcelain";
  }

  /* ── Overview ───────────────────────────────────────────── */
  function renderOverview() {
    const grid = $("#ov-grid");
    if (!grid) return;
    const open = [...wins.values()];
    grid.innerHTML = open.length ? open.map((w, i) => `
      <div class="ov-card" style="animation-delay:${i * 45}ms">
        <button class="ov-thumb" data-ov="${esc(w.id)}" style="width:100%;border:none;cursor:pointer">
          <span class="ov-glyph">${ShritiIcons.get(w.id)}</span>
        </button>
        <div class="ov-meta">
          <span class="ov-name">${esc(w.meta.name)}</span>
          <span style="display:flex;gap:5px">
            <button class="soft-btn" data-ov="${esc(w.id)}" style="padding:2px 9px">Open</button>
            <button class="ov-close-w" data-ovclose="${esc(w.id)}" aria-label="Close window">✕</button>
          </span>
        </div>
      </div>`).join("") : `<div class="ov-empty">No windows are open. The desktop is enjoying the space.</div>`;
    $$("[data-ov]", grid).forEach((b) => b.onclick = () => {
      const id = b.dataset.ov;
      closeAllOverlays();
      if (wins.has(id) && wins.get(id).el.classList.contains("is-minimised")) restoreWindow(id);
      focusWindow(id);
    });
    $$("[data-ovclose]", grid).forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      closeWindow(b.dataset.ovclose);
      setTimeout(renderOverview, 360);
    });
  }

  /* ── Menus ──────────────────────────────────────────────── */
  function renderContextMenu(x, y) {
    const menu = $("#ctx-menu");
    if (!menu) return;
    menu.innerHTML = `
      <button class="ctx-item" data-act="wallpaper"><span>Change wallpaper</span><small>Settings</small></button>
      <button class="ctx-item" data-act="overview"><span>Show all windows</span><small>F3</small></button>
      <button class="ctx-item" data-act="note"><span>New note</span><small>Notes</small></button>
      <div class="ctx-sep"></div>
      <button class="ctx-item" data-act="lock"><span>Lock screen</span><small>⌃⌘Q</small></button>
      ${window.SHRITIOS_PUBLISHED ? "" : `<button class="ctx-item" data-act="studio"><span>Open Studio</span><small>dev</small></button>`}`;
    menu.style.left = Math.min(window.innerWidth - 240, Math.max(8, x)) + "px";
    menu.style.top = Math.min(window.innerHeight - 230, Math.max(44, y)) + "px";
    menu.hidden = false;
    $$("[data-act]", menu).forEach((b) => b.onclick = () => {
      menu.hidden = true;
      const act = b.dataset.act;
      if (act === "wallpaper") openApp("settings", { tab: "wallpaper" });
      if (act === "overview") openOverlay("overview");
      if (act === "note") openApp("notes");
      if (act === "lock") lockNow();
      if (act === "studio" && window.ShritiAdmin) window.ShritiAdmin.open("project");
    });
  }

  function renderBarMenu(kind, anchor) {
    const menu = $("#ctx-menu");
    if (!menu) return;
    const appList = allApps();
    if (kind === "view") {
      menu.innerHTML = `
        <button class="ctx-item" data-act="overview"><span>Overview</span><small>F3</small></button>
        <button class="ctx-item" data-act="widgets"><span>Toggle widgets</span></button>
        <button class="ctx-item" data-act="wallpaper"><span>Wallpaper settings</span></button>
        <button class="ctx-item" data-act="closeall"><span>Close all windows</span></button>`;
    } else if (kind === "go") {
      menu.innerHTML = appList.slice(0, 9).map((a) => `<button class="ctx-item" data-open="${esc(a.id)}"><span>${esc(a.name)}</span></button>`).join("");
    } else {
      menu.innerHTML = `
        <button class="ctx-item" data-act="settings"><span>System settings</span></button>
        ${window.SHRITIOS_PUBLISHED ? "" : `<button class="ctx-item" data-act="studio"><span>Admin Studio</span><small>dev</small></button>`}
        <div class="ctx-sep"></div>
        <button class="ctx-item" data-act="lock"><span>Lock screen</span></button>
        <button class="ctx-item" data-act="restart"><span>Restart</span></button>`;
    }
    const rect = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, rect.left - 6) + "px";
    menu.style.top = (rect.bottom + 6) + "px";
    menu.hidden = false;
    $$("[data-open]", menu).forEach((b) => b.onclick = () => { menu.hidden = true; openApp(b.dataset.open); });
    $$("[data-act]", menu).forEach((b) => b.onclick = () => {
      menu.hidden = true;
      const act = b.dataset.act;
      if (act === "overview") openOverlay("overview");
      if (act === "widgets") { ShritiStore.setPrefs({ showWidgets: !ShritiStore.getPrefs().showWidgets }); applyPreferences(); }
      if (act === "wallpaper") openApp("settings", { tab: "wallpaper" });
      if (act === "settings") openApp("settings");
      if (act === "studio" && window.ShritiAdmin) window.ShritiAdmin.open("project");
      if (act === "lock") lockNow();
      if (act === "restart") powerAction("restart");
      if (act === "closeall") [...wins.keys()].forEach(closeWindow);
    });
  }

  /* ── Power ──────────────────────────────────────────────── */
  function powerAction(type) {
    $("#power-menu").hidden = true;
    const screen = $("#power-screen");
    const msg = $("#power-msg");
    if (type === "lock") { lockNow(); return; }
    if (type === "restart") {
      if (screen) screen.classList.add("is-on");
      if (msg) msg.textContent = "Restarting";
      [...wins.keys()].forEach((id) => { const w = wins.get(id); if (w) { w.el.remove(); wins.delete(id); } });
      renderDock();
      setTimeout(() => {
        if (screen) screen.classList.remove("is-on");
        runBoot(true);
      }, 1100);
      return;
    }
    if (screen) screen.classList.add("is-on");
    if (msg) msg.textContent = type === "sleep" ? "Asleep · tap to wake" : "Powered off";
    const wake = $("#power-wake");
    if (wake) wake.onclick = () => {
      if (type === "shutdown") { runBoot(false); }
      if (screen) screen.classList.remove("is-on");
    };
  }

  /* ── Import wallpaper (Studio bridge) ───────────────────── */
  // delegated above

  /* ── Init ───────────────────────────────────────────────── */
  function init() {
    applyPreferences();
    notifications = (ShritiStore.getContent().notifications || []).map((n) => ({ ...n, app: n.app || "ShritiOS" }));
    renderSurfaces();
    updateClocks();
    setInterval(updateClocks, 10000);

    // Lock screen interactions
    const unlockBtn = $("#lock-unlock");
    if (unlockBtn) unlockBtn.onclick = (e) => { e.stopPropagation(); unlock(); };
    $("#lock").addEventListener("click", (e) => {
      if (e.target.closest(".lock-unlock")) return;
      unlock();
    });
    window.addEventListener("keydown", (e) => {
      const lock = $("#lock");
      if (lock && !lock.classList.contains("is-unlocked") && !lock.classList.contains("hidden")) unlock();
    });

    // Menu bar
    const logo = $("#mb-logo");
    logo.onclick = () => {
      logoClicks++;
      if (logoClicks === 5) { notify("Secret", ShritiStore.getContent().easterEggs.logoClicks, "about"); logoClicks = 0; }
      else openOverlay("overview");
    };
    logo.addEventListener("contextmenu", (e) => e.preventDefault());
    const searchBtn = $("#mb-search");
    if (searchBtn) searchBtn.onclick = () => openOverlay("spotlight");
    decorateRanges();
    const ccBtn = $("#mb-cc");
    if (ccBtn) ccBtn.onclick = () => { const cc = $("#cc"); if (cc.hidden) openOverlay("cc"); else closeAllOverlays(); };
    const bell = $("#mb-notifs");
    if (bell) bell.onclick = () => { const p = $("#notif-panel"); if (p.hidden) openOverlay("notif-panel"); else closeAllOverlays(); };
    const powerBtn = $("#mb-power");
    if (powerBtn) powerBtn.onclick = () => { const m = $("#power-menu"); if (m.hidden) openOverlay("power-menu"); else closeAllOverlays(); };
    const overviewBtn = $("#mb-overview");
    if (overviewBtn) overviewBtn.onclick = () => openOverlay("overview");
    $$(".mb-menu").forEach((b) => b.onclick = () => renderBarMenu(b.dataset.menu, b));
    $("#admin-open").onclick = () => { if (window.ShritiAdmin) window.ShritiAdmin.open("project"); };

    $("#scrim").onclick = () => closeAllOverlays();
    $("#np-clear").onclick = () => { notifications = []; renderNotifications(); renderLockNote(); };
    $$("#power-menu [data-power]").forEach((b) => b.onclick = () => powerAction(b.dataset.power));
    $("#ov-close").onclick = () => closeAllOverlays();

    // Spotlight
    const spotInput = $("#spot-input");
    if (spotInput) {
      spotInput.oninput = () => renderSpotlight(spotInput.value);
      spotInput.onkeydown = (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); spotIndex = Math.min(spotHits.length - 1, spotIndex + 1); paintSpotActive(); }
        if (e.key === "ArrowUp") { e.preventDefault(); spotIndex = Math.max(0, spotIndex - 1); paintSpotActive(); }
        if (e.key === "Enter") { e.preventDefault(); runHit(spotIndex); }
      };
    }
    function paintSpotActive() {
      $$(".spot-row").forEach((row, i) => row.classList.toggle("is-active", i === spotIndex));
      const active = $$(".spot-row")[spotIndex];
      if (active) active.scrollIntoView({ block: "nearest" });
    }

    // Desktop interactions
    const desktop = $("#desktop");
    desktop.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".win")) return;
      e.preventDefault();
      renderContextMenu(e.clientX, e.clientY);
    });
    desktop.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".win") || e.target.closest(".widget") || e.target.closest(".shortcut") || e.target.closest(".greeting")) return;
      $$(".win").forEach((w) => w.classList.remove("is-focused"));
      const label = $("#mb-app");
      if (label) label.textContent = "Desktop";
    });

    // Greeting
    $("#greet-notifs").onclick = () => openOverlay("notif-panel");
    $$("[data-open]").forEach((b) => b.onclick = () => openApp(b.dataset.open));

    // Widgets
    $("#cal-prev").onclick = () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); };
    $("#cal-next").onclick = () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); };
    $("#wm-play").onclick = () => togglePlay();
    $("#wg-photo").onclick = () => openApp("photos");
    $("#vibe-btn").onclick = () => { const v = $("#vibe-text"); if (v) { v.style.opacity = "0"; setTimeout(() => { v.textContent = VIBES[Math.floor(Math.random() * VIBES.length)]; v.style.opacity = "1"; }, 160); } };

    // Dynamic island
    const toggleIsland = () => {
      const island = $("#island");
      island.classList.toggle("is-expanded");
      island.dataset.mode = "idle";
      if (island.classList.contains("is-expanded")) drawIslandExpanded(); else updateIsland();
    };
    $("#island").onclick = toggleIsland;
    $("#island").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleIsland(); } };

    // Mobile
    $("#m-unlock").onclick = (e) => { e.stopPropagation(); unlock(); };
    $("#m-lock").addEventListener("click", (e) => { if (!e.target.closest(".ml-unlock")) unlock(); });
    const ml = $("#m-lock");
    let touchStart = null;
    ml.addEventListener("touchstart", (e) => { touchStart = e.touches[0].clientY; }, { passive: true });
    ml.addEventListener("touchend", (e) => {
      if (touchStart == null) return;
      const dy = touchStart - (e.changedTouches[0] || {}).clientY;
      if (dy > 50) unlock();
      touchStart = null;
    });
    $("#m-app-back").onclick = () => closeMobileApp();
    const homebar = $$(".m-homebar");
    homebar.forEach((hb) => hb.addEventListener("click", () => closeMobileApp()));
    $("#m-app-more").onclick = () => openMobileSheet("cc");
    $("#m-status-time").addEventListener("click", () => {});
    const statusTime = $(".m-status-time");
    if (statusTime) statusTime.addEventListener("click", () => openMobileSheet("notifs"));
    const statusRight = $(".m-status-right");
    if (statusRight) statusRight.addEventListener("click", () => openMobileSheet("cc"));
    const clockWidget = $("#m-clock-widget");
    if (clockWidget) clockWidget.addEventListener("click", () => openMobileSheet("cc"));
    const noteWidget = $("#m-note-widget");
    if (noteWidget) noteWidget.addEventListener("click", () => openMobileApp("notes"));
    const letterBtns = $$(".m-letter-btn");
    letterBtns.forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openMobileApp("letters"); }));

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "k") { e.preventDefault(); openOverlay("spotlight"); }
      if (meta && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); openOverlay("overview"); }
      if (e.key === "F3") { e.preventDefault(); openOverlay("overview"); }
      if (e.key === "Escape") {
        if (isOverlayOpen()) closeAllOverlays();
        else if (mobileApp) closeMobileApp();
      }
    });

    document.addEventListener("pointerdown", (e) => {
      const menu = $("#ctx-menu");
      if (menu && !menu.hidden && !e.target.closest("#ctx-menu") && !e.target.closest(".mb-menu")) menu.hidden = true;
      const cc = $("#cc"); const np = $("#notif-panel"); const pm = $("#power-menu");
      if (cc && !cc.hidden && !e.target.closest("#cc") && !e.target.closest("#mb-cc")) cc.hidden = true;
      if (np && !np.hidden && !e.target.closest("#notif-panel") && !e.target.closest("#mb-notifs") && !e.target.closest(".toast")) np.hidden = true;
      if (pm && !pm.hidden && !e.target.closest("#power-menu") && !e.target.closest("#mb-power")) pm.hidden = true;
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { if (!audio.paused) audio.pause(); }
    });

    mqMobile.addEventListener("change", () => {
      renderSurfaces();
      applyPreferences();
      if (!isMobile()) { closeMobileApp(); }
      else { [...wins.keys()].forEach((id) => { const w = wins.get(id); if (w) { w.el.remove(); wins.delete(id); } }); }
    });

    window.addEventListener("resize", () => {
      wins.forEach((w) => {
        if (w.max) {
          w.el.style.width = (window.innerWidth - 24) + "px";
          w.el.style.height = (window.innerHeight - 136) + "px";
        }
        const r = w.el.getBoundingClientRect();
        if (r.left > window.innerWidth - 120) w.el.style.left = Math.max(8, window.innerWidth - 240) + "px";
        if (r.top > window.innerHeight - 90) w.el.style.top = Math.max(40, window.innerHeight - 200) + "px";
      });
    });

    runBoot(false);
  }

  /* Mobile sheets */
  function openMobileSheet(kind) {
    const cc = $("#m-cc");
    const nt = $("#m-notifs");
    if (!cc || !nt) return;
    const prefs = ShritiStore.getPrefs();
    if (kind === "cc") {
      cc.innerHTML = `
        <div class="m-sheet-grip"></div>
        <h3>Control Centre</h3>
        <div class="ms-sub">${prefs.theme === "dark" ? "Obsidian" : "Porcelain"} · ${prefs.sounds ? "sound on" : "silent"}</div>
        <div class="m-cc-grid">
          <button class="cc-tile ${prefs.theme === "dark" ? "is-on" : ""}" data-mt="theme"><span class="ct-ico">${ShritiIcons.glyph("gear", 14)}</span><span class="ct-t">Dark mode</span></button>
          <button class="cc-tile ${prefs.sounds ? "is-on" : ""}" data-mt="sounds"><span class="ct-ico">${ShritiIcons.glyph("volume", 14)}</span><span class="ct-t">Sounds</span></button>
          <button class="cc-tile ${prefs.focus ? "is-on" : ""}" data-mt="focus"><span class="ct-ico">${ShritiIcons.glyph("star", 14)}</span><span class="ct-t">Focus</span></button>
          <button class="cc-tile ${prefs.dockMagnify ? "is-on" : ""}" data-mt="magnify"><span class="ct-ico">${ShritiIcons.glyph("sparkle", 14)}</span><span class="ct-t">Magnify</span></button>
        </div>
        <div class="m-cc-sliders">
          <label class="m-cc-slider"><span>☀</span><input class="range" type="range" id="m-bright" min="40" max="100" value="${prefs.brightness}" aria-label="Brightness"></label>
          <label class="m-cc-slider"><span>🔈</span><input class="range" type="range" id="m-vol" min="0" max="1" step="0.02" value="${prefs.volume}" aria-label="Volume"></label>
        </div>
        <div class="tiny-label" style="margin-bottom:8px">Accent</div>
        <div class="cc-swatches">${[["rose", "#c9597f"], ["plum", "#8560b8"], ["champagne", "#b1864f"], ["mint", "#4f8f7a"], ["sky", "#4f7fa8"]].map(([id, hex]) => `<button class="cc-swatch ${prefs.accent === id ? "is-active" : ""}" style="background:${hex}" data-ma="${id}" aria-label="${id}"></button>`).join("")}</div>
        <div style="height:14px"></div>`;
      $$("[data-mt]", cc).forEach((b) => b.onclick = () => {
        const id = b.dataset.mt;
        if (id === "theme") ShritiStore.setPrefs({ theme: prefs.theme === "dark" ? "light" : "dark" });
        if (id === "sounds") ShritiStore.setPrefs({ sounds: !prefs.sounds });
        if (id === "focus") ShritiStore.setPrefs({ focus: !prefs.focus });
        if (id === "magnify") ShritiStore.setPrefs({ dockMagnify: !prefs.dockMagnify });
        applyPreferences(); renderSurfaces(); openMobileSheet("cc");
      });
      $$("[data-ma]", cc).forEach((b) => b.onclick = () => { ShritiStore.setPrefs({ accent: b.dataset.ma }); applyPreferences(); openMobileSheet("cc"); });
      $("#m-bright").oninput = (e) => setBrightness(Number(e.target.value));
      $("#m-vol").oninput = (e) => ShritiStore.setPrefs({ volume: Number(e.target.value) });
      nt.classList.remove("is-open");
      cc.classList.add("is-open");
    } else {
      nt.innerHTML = `
        <div class="m-sheet-grip"></div>
        <div class="m-sheet-title-row"><div><h3>Notifications</h3><div class="ms-sub">${notifications.length ? notifications.length + " waiting" : "All quiet"}</div></div>
        <button class="btn tiny" id="m-clear">Clear</button></div>
        ${notifications.length ? notifications.map((n) => `
          <div class="m-notif"><span class="mn-ic">✦</span><div><div class="mn-t">${esc(n.title)}</div><div class="mn-b">${esc(n.body)}</div><div class="mn-time">${esc(n.time)}</div></div></div>`).join("") : `<div class="m-empty">Nothing new. Enjoy the quiet.</div>`}
        <div style="height:16px"></div>`;
      $("#m-clear").onclick = () => { notifications = []; renderNotifications(); renderLockNote(); openMobileSheet("notifs"); };
      cc.classList.remove("is-open");
      nt.classList.add("is-open");
    }
  }

  function closeSheets() {
    ["#m-cc", "#m-notifs"].forEach((sel) => { const el = $(sel); if (el) el.classList.remove("is-open"); });
  }

  document.addEventListener("input", (e) => {
    if (e.target && e.target.type === "range") decorateRanges(e.target.parentNode || document);
  });

  return {
    init,
    openApp,
    notify,
    chime,
    click,
    applyPreferences,
    renderSurfaces,
    renderMobileShell,
    importWallpaper,
    setBrightness,
    music: {
      getAudio: () => audio,
      getState: () => ({ currentTrackIdx: trackIdx, isPlaying: playing, isShuffle: shuffle, isRepeat: repeat }),
      setShuffle: (v) => { shuffle = v; },
      setRepeat: (v) => { repeat = v; },
      sync: syncMusic,
      loadTrack,
      togglePlay
    }
  };
})();
