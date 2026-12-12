/* ══════════════════════════════════════════════════════════════
   ShritiOS — applications
   Every app has a different shape on purpose.
   ══════════════════════════════════════════════════════════════ */

window.ShritiApps = (() => {
  const META = [
    { id: "about", name: "About Me", tag: "Profile" },
    { id: "photos", name: "Photos", tag: "Gallery" },
    { id: "videos", name: "Videos", tag: "Cinema" },
    { id: "music", name: "Music", tag: "Player" },
    { id: "messages", name: "Messages", tag: "Chat" },
    { id: "files", name: "My Files", tag: "Files" },
    { id: "arcade", name: "Arcade", tag: "Games" },
    { id: "notes", name: "Notes", tag: "Notes" },
    { id: "shritinet", name: "ShritiNet", tag: "Browser" },
    { id: "appstore", name: "App Store", tag: "Store" },
    { id: "settings", name: "Settings", tag: "System" },
    { id: "recycle", name: "Recycle Bin", tag: "Bin" },
    { id: "letters", name: "Letters", tag: "Life" },
    { id: "moodjar", name: "Mood Jar", tag: "Wellbeing" },
    { id: "sketchpad", name: "Sketchpad", tag: "Create" },
    { id: "mystery", name: "Mystery Box", tag: "Classified" }
  ];

  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const nl2br = (value) => esc(value).replace(/\n/g, "<br>");
  const icon = (id) => ShritiIcons.get(id);
  const gl = (name, size) => ShritiIcons.glyph(name, size);

  let photoTimer = null;

  function host(el) {
    const cleanups = [];
    return {
      el,
      later(fn, ms) { const t = setTimeout(fn, ms); cleanups.push(() => clearTimeout(t)); return t; },
      every(fn, ms) { const t = setInterval(fn, ms); cleanups.push(() => clearInterval(t)); return t; },
      on(target, type, fn, opts) { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); },
      done() { cleanups.forEach((fn) => { try { fn(); } catch {} }); cleanups.length = 0; }
    };
  }

  function render(appId, container, params = {}) {
    if (!container) return;
    if (typeof container.__cleanup === "function") { try { container.__cleanup(); } catch {} }
    const h = host(container);
    const map = {
      about: renderAbout, photos: renderPhotos, videos: renderVideos, music: renderMusic,
      messages: renderMessages, files: renderFiles, arcade: renderArcade, notes: renderNotes,
      shritinet: renderShritiNet, appstore: renderAppStore, settings: renderSettings,
      recycle: renderRecycle, letters: renderLetters, moodjar: renderMoodJar,
      sketchpad: renderSketchpad, mystery: renderMystery
    };
    if (map[appId]) {
      try { map[appId](h, params); }
      catch (err) {
        console.error("ShritiOS app error:", appId, err);
        container.innerHTML = `<div class="view"><div class="empty">${icon("settings")}<b>This app had a moment.</b><span>${esc(err.message)}</span></div></div>`;
      }
    }
    container.__cleanup = () => h.done();
  }

  /* ══════════════ 01 · ABOUT ══════════════ */
  function renderAbout(h) {
    const c = ShritiStore.getContent();
    const a = c.about;
    const avatar = c.meta.avatarUrl
      ? `<img src="${esc(c.meta.avatarUrl)}" alt="${esc(c.meta.ownerName)}">`
      : esc((c.meta.ownerName || "S").slice(0, 1));

    h.el.innerHTML = `
      <div class="about">
        <div class="about-portrait">
          <div class="ap-frame">${avatar}</div>
          <div class="ap-name">${esc(c.meta.ownerName)}</div>
          <div class="ap-role">${esc(a.headline)}</div>
          <dl class="ap-meta">
            <div><dt>System</dt><dd>${esc(c.meta.osName)} ${esc(c.meta.version)}</dd></div>
            <div><dt>Edition</dt><dd>${esc(c.meta.edition)}</dd></div>
            <div><dt>Made by</dt><dd>${esc(c.meta.creatorName)}</dd></div>
            <div><dt>Audience</dt><dd>One</dd></div>
          </dl>
        </div>
        <div class="about-body">
          <p class="about-quote">${esc(a.tagline)}</p>
          <p class="about-bio">${nl2br(a.bio)}</p>
          <div class="sec-title">Trait constellation</div>
          <div class="trait-list">
            ${a.traits.map((t, i) => `
              <button class="trait ${i === 0 ? "is-open" : ""}" data-trait="${i}">
                <span class="tr-i">0${i + 1}</span>
                <span><span class="tr-l">${esc(t.label)}</span><span class="tr-d">${esc(t.detail)}</span></span>
              </button>`).join("")}
          </div>
          <div class="sec-title">System telemetry</div>
          <div class="meters">
            ${a.stats.map((s) => `
              <div class="meter">
                <div class="m-top"><b>${esc(s.label)}</b><span>${Number(s.value) || 0}%</span></div>
                <div class="meter-track"><div class="meter-fill" data-v="${Math.max(0, Math.min(100, Number(s.value) || 0))}"></div></div>
              </div>`).join("")}
          </div>
          <div class="sec-title">Field notes</div>
          <ul class="field-notes">${a.observations.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>
        </div>
      </div>`;

    h.el.querySelectorAll("[data-trait]").forEach((btn) => {
      btn.addEventListener("click", () => {
        h.el.querySelectorAll(".trait").forEach((b) => b.classList.remove("is-open"));
        btn.classList.add("is-open");
      });
    });
    requestAnimationFrame(() => {
      h.el.querySelectorAll(".meter-fill").forEach((fill, i) => {
        setTimeout(() => { fill.style.width = fill.dataset.v + "%"; }, 120 + i * 90);
      });
    });
  }

  /* ══════════════ 02 · PHOTOS ══════════════ */
  function renderPhotos(h, params = {}) {
    const photos = ShritiStore.getContent().photos;
    const albums = ["All", ...new Set(photos.map((p) => p.album).filter(Boolean))];
    let album = params.album || "All";

    function draw() {
      const list = album === "All" ? photos : photos.filter((p) => p.album === album);
      const hasReal = photos.some((p) => p.src);
      h.el.innerHTML = `
        <div class="view">
          <div class="photos-head">
            <div>
              <h2>Photos</h2>
              <div class="meta">${photos.length} frames · ${albums.length - 1} albums</div>
            </div>
            <div class="chip-row">${albums.map((al) => `<button class="chip ${al === album ? "is-on" : ""}" data-album="${esc(al)}">${esc(al)}</button>`).join("")}</div>
          </div>
          ${!hasReal ? `
          <div class="photo-empty">
            <div class="pe-stack" aria-hidden="true"><i></i><i></i><i></i></div>
            <h3>This gallery is waiting for its first photograph</h3>
            <p>Studio copies pictures into <b>assets/photos</b> and keeps the captions in the page, so they stay after a refresh.</p>
            <div class="pe-actions">
              <button class="btn primary" id="pe-studio">Open Studio → Photos</button>
              <span class="tiny-label">${photos.length} empty slots ready</span>
            </div>
          </div>` : ""}
          ${list.length && hasReal ? `<div class="photo-columns">
            ${list.map((p, i) => `
              <button class="ph" data-idx="${i}" aria-label="${esc(p.caption || "Photo")}">
                ${p.src
                  ? `<span class="ph-img" style="--ar:${[1, 0.8, 1.25, 0.7][i % 4]};background-image:url('${esc(p.src)}')"></span>`
                  : `<span class="ph-img is-empty" style="--ar:${[1, 0.8, 1.25, 0.7][i % 4]}"><span class="ph-in">${gl("image", 20)}<span>${esc(p.album || "Photo")}</span></span></span>`}
                <span class="ph-cap ${p.src ? "" : "is-static"}">${esc(p.caption || "")}</span>
              </button>`).join("")}
          </div>` : hasReal ? `<div class="empty">${gl("image", 34)}<b>No photos in this album</b><span>Nothing filed under ${esc(album)} yet. Pick another album above.</span></div>` : ""}
        </div>`;

      h.el.querySelectorAll("[data-album]").forEach((b) => b.addEventListener("click", () => { album = b.dataset.album; draw(); }));
      const studioBtn = h.el.querySelector("#pe-studio");
      if (studioBtn) studioBtn.onclick = () => {
        if (window.ShritiAdmin && !window.SHRITIOS_PUBLISHED) window.ShritiAdmin.open("photos");
        else ShritiOS.notify("Photos", "Open Studio in the development edition to import photographs.");
      };
      h.el.querySelectorAll(".ph").forEach((tile) => tile.addEventListener("click", () => {
        openLightbox(list, Number(tile.dataset.idx) || 0);
      }));
    }

    function openLightbox(list, start) {
      let i = start;
      const host = document.getElementById("lightbox-root");
      host.innerHTML = "";
      const box = document.createElement("div");
      box.className = "lb";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      host.appendChild(box);

      const drawLb = () => {
        const p = list[i];
        box.innerHTML = `
          <div class="lb-bar">
            <span class="lb-meta">${i + 1} / ${list.length}</span>
            <button class="lb-btn" data-lb-close>Close</button>
          </div>
          <div class="lb-img-wrap">
            ${p.src ? `<img src="${esc(p.src)}" alt="${esc(p.caption || "")}">` : `<div class="empty" style="width:min(320px,80vw);background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.2);color:rgba(255,255,255,.7)">${gl("image", 32)}<b>Placeholder frame</b><span>Import a photograph in Studio to fill this slot.</span></div>`}
            <button class="lb-nav lb-prev" aria-label="Previous">‹</button>
            <button class="lb-nav lb-next" aria-label="Next">›</button>
          </div>
          <div class="lb-cap">${esc(p.caption || "Untitled")}</div>
          <div class="lb-meta">${esc(p.album || "")}</div>`;
        box.querySelector("[data-lb-close]").onclick = close;
        box.querySelector(".lb-prev").onclick = () => { i = (i - 1 + list.length) % list.length; drawLb(); };
        box.querySelector(".lb-next").onclick = () => { i = (i + 1) % list.length; drawLb(); };
      };
      const onKey = (e) => {
        if (e.key === "Escape") close();
        if (e.key === "ArrowLeft") { i = (i - 1 + list.length) % list.length; drawLb(); }
        if (e.key === "ArrowRight") { i = (i + 1) % list.length; drawLb(); }
      };
      function close() { document.removeEventListener("keydown", onKey); box.remove(); host.innerHTML = ""; }
      document.addEventListener("keydown", onKey);
      box.addEventListener("click", (e) => { if (e.target === box) close(); });
      drawLb();
    }

    draw();
  }

  /* ══════════════ 03 · VIDEOS ══════════════ */
  function renderVideos(h, params = {}) {
    const videos = ShritiStore.getContent().videos;
    let idx = Math.max(0, videos.findIndex((v) => v.id === params.videoId));
    let rate = 1;

    function draw() {
      const v = videos[idx] || { title: "Empty shelf", desc: "No videos yet." };
      h.el.innerHTML = `
        <div class="cinema">
          <div class="cine-main">
            <div class="cine-stage">
              ${v.src
                ? `<video id="cine-video" src="${esc(v.src)}" controls preload="metadata" playsinline></video>`
                : `<div class="cine-poster" ${v.thumb ? `style="background-image:url('${esc(v.thumb)}')"` : ""}>
                     ${v.thumb ? "" : `<div class="cine-noposter">No file yet — add an MP4 or WebM in Studio</div>`}
                   </div>`}
              ${v.src ? "" : `<button class="cine-play" id="cine-play" aria-label="Play">${gl("play", 22)}</button>`}
            </div>
            <div>
              <div class="cine-title">${esc(v.title)}</div>
              <div class="cine-desc">${esc(v.desc || "")}</div>
              <div class="cine-tools">
                <div class="chip-row">
                  <span class="chip">${esc(v.collection || "Unfiled")}</span>
                  <span class="chip">${esc(v.duration || "0:00")}</span>
                  <span class="chip">${v.src ? "Ready" : "Awaiting import"}</span>
                </div>
                <select class="cine-select" id="cine-rate" aria-label="Playback speed">
                  ${[0.75, 1, 1.25, 1.5, 2].map((r) => `<option value="${r}" ${r === rate ? "selected" : ""}>${r}×</option>`).join("")}
                </select>
              </div>
            </div>
          </div>
          <aside class="cine-rail">
            <span class="tiny-label">In this collection</span>
            ${videos.map((video, i) => `
              <button class="cine-item ${i === idx ? "is-on" : ""}" data-v="${i}">
                <span class="cine-thumb" ${video.thumb ? `style="background-image:url('${esc(video.thumb)}')"` : ""}>${video.thumb ? "" : gl("play", 12)}</span>
                <span style="min-width:0"><span class="ci-t">${esc(video.title)}</span><span class="ci-d">${esc(video.duration || "")} · ${esc(video.collection || "")}</span></span>
              </button>`).join("") || `<p class="tiny-label">Nothing imported.</p>`}
          </aside>
        </div>`;

      const video = h.el.querySelector("#cine-video");
      if (video) {
        video.playbackRate = rate;
        const rateSel = h.el.querySelector("#cine-rate");
        if (rateSel) rateSel.value = String(rate);
        if (rate !== 1) video.playbackRate = rate;
      }
      const rateSel = h.el.querySelector("#cine-rate");
      if (rateSel) rateSel.onchange = () => { rate = Number(rateSel.value); const vd = h.el.querySelector("#cine-video"); if (vd) vd.playbackRate = rate; };
      const playBtn = h.el.querySelector("#cine-play");
      if (playBtn) playBtn.onclick = () => ShritiOS.notify("Videos", "This slot is empty. Import a clip in Studio, save, and it will play here.");
      h.el.querySelectorAll("[data-v]").forEach((b) => b.addEventListener("click", () => { idx = Number(b.dataset.v); draw(); }));
    }
    draw();
  }

  /* ══════════════ 04 · MUSIC ══════════════ */
  function renderMusic(h) {
    const tracks = ShritiStore.getContent().music;
    const m = ShritiOS.music;
    if (!tracks.length) {
      h.el.innerHTML = `<div class="view"><div class="empty">${gl("sparkle", 32)}<b>The shelves are empty</b><span>Add tracks in Studio → Music.</span></div></div>`;
      return;
    }

    function draw() {
      const st = m.getState();
      const t = tracks[st.currentTrackIdx] || tracks[0];
      const audio = m.getAudio();
      const dur = Number.isFinite(audio.duration) && audio.duration ? audio.duration : 0;
      const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      h.el.innerHTML = `
        <div class="player">
          <div class="pl-left">
            <div class="pl-disc ${st.isPlaying ? "is-playing" : ""}">
              <div class="pl-disc-art">${t.art ? `<img src="${esc(t.art)}" alt="">` : gl("music", 26)}</div>
            </div>
            <div>
              <div class="pl-title">${esc(t.title)}</div>
              <div class="pl-artist">${esc(t.artist)}</div>
            </div>
            <div class="pl-scrub">
              <span id="pl-cur">${fmt(cur)}</span>
              <input class="range" type="range" id="pl-seek" min="0" max="${dur || 100}" step="0.1" value="${Math.min(cur, dur || 100)}" aria-label="Seek">
              <span>${dur ? fmt(dur) : esc(t.duration || "0:00")}</span>
            </div>
            <div class="pl-controls">
              <button class="pl-btn ${st.isShuffle ? "is-on" : ""}" id="pl-shuffle" aria-label="Shuffle">${gl("shuffle", 15)}</button>
              <button class="pl-btn" id="pl-prev" aria-label="Previous">${gl("prev", 15)}</button>
              <button class="pl-btn main" id="pl-play" aria-label="${st.isPlaying ? "Pause" : "Play"}">${gl(st.isPlaying ? "pause" : "play", 17)}</button>
              <button class="pl-btn" id="pl-next" aria-label="Next">${gl("next", 15)}</button>
              <button class="pl-btn ${st.isRepeat ? "is-on" : ""}" id="pl-repeat" aria-label="Repeat">${gl("repeat", 15)}</button>
            </div>
            <div class="pl-vol">${gl("volume", 15)}<input class="range" type="range" id="pl-vol" min="0" max="1" step="0.02" value="${audio.volume}" aria-label="Volume"></div>
          </div>
          <div class="pl-queue">
            <span class="tiny-label">Queue · ${tracks.length} tracks</span>
            ${tracks.map((tr, i) => `
              <button class="q-item ${i === st.currentTrackIdx ? "is-on" : ""}" data-track="${i}">
                <span class="q-num">${String(i + 1).padStart(2, "0")}</span>
                <span style="min-width:0"><span class="q-t">${esc(tr.title)}</span><span class="q-a">${esc(tr.artist)}</span></span>
                <span class="q-d">${esc(tr.duration || "")}</span>
              </button>`).join("")}
            ${tracks.every((x) => !x.src) ? `<div class="set-note" style="padding:10px 2px">No audio files yet. Import them in Studio → Music and they will play right here, and keep playing when you close this window.</div>` : ""}
          </div>
        </div>`;

      h.el.querySelector("#pl-play").onclick = () => { m.togglePlay(); draw(); };
      h.el.querySelector("#pl-prev").onclick = () => { m.loadTrack(st.currentTrackIdx - 1, true); draw(); };
      h.el.querySelector("#pl-next").onclick = () => { m.loadTrack(st.currentTrackIdx + 1, true); draw(); };
      h.el.querySelector("#pl-shuffle").onclick = () => { m.setShuffle(!st.isShuffle); ShritiOS.music.sync(); draw(); };
      h.el.querySelector("#pl-repeat").onclick = () => { m.setRepeat(!st.isRepeat); ShritiOS.music.sync(); draw(); };
      h.el.querySelector("#pl-vol").oninput = (e) => { audio.volume = Number(e.target.value); ShritiStore.setPrefs({ volume: audio.volume }); };
      h.el.querySelector("#pl-seek").oninput = (e) => {
        if (Number.isFinite(audio.duration) && audio.duration) audio.currentTime = Number(e.target.value);
      };
      h.el.querySelectorAll("[data-track]").forEach((b) => b.addEventListener("click", () => {
        m.loadTrack(Number(b.dataset.track), true); draw();
      }));
    }

    draw();
    h.on(document, "shritios:track", () => draw());
    const audio = m.getAudio();
    const onTime = () => {
      const cur = h.el.querySelector("#pl-cur");
      const seek = h.el.querySelector("#pl-seek");
      if (cur) cur.textContent = fmt(audio.currentTime || 0);
      if (seek && Number.isFinite(audio.duration) && audio.duration) {
        seek.max = audio.duration;
        seek.value = audio.currentTime || 0;
        const pct = ((audio.currentTime || 0) / audio.duration) * 100;
        seek.style.setProperty("--pct", pct + "%");
      }
    };
    h.on(audio, "timeupdate", onTime);
    h.on(audio, "play", draw);
    h.on(audio, "pause", draw);
  }

  const fmt = (s) => {
    if (!Number.isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m + ":" + String(sec).padStart(2, "0");
  };

  /* ══════════════ 05 · MESSAGES ══════════════ */
  function renderMessages(h) {
    const c = ShritiStore.getContent();
    const thread = c.messages.map((m) => ({ ...m }));
    let busy = false;

    function draw(typing = false) {
      h.el.innerHTML = `
        <div class="chat">
          <div class="chat-head">
            <div class="chat-av">P</div>
            <div><div class="chat-who">${esc(c.meta.creatorName)}</div><div class="chat-status">online · probably debugging</div></div>
          </div>
          <div class="chat-scroll" id="chat-scroll">
            ${thread.map((m) => `
              <div class="bubble-row ${m.sender === "shriti" ? "right" : "left"}">
                <div class="bubble">${nl2br(m.text)}</div>
                <div class="bt">${esc(m.time || "")}</div>
              </div>`).join("")}
            ${typing ? `<div class="bubble-row left"><div class="bubble typing"><i></i><i></i><i></i></div></div>` : ""}
          </div>
          <div class="chat-quick">
            ${c.quickReplies.map((qr, i) => `<button class="chip" data-reply="${i}">${esc(qr.label)}</button>`).join("")}
          </div>
          <form class="chat-input" id="chat-form">
            <input id="chat-text" placeholder="Write something back…" autocomplete="off" aria-label="Message">
            <button class="chat-send" type="submit" aria-label="Send">${gl("send", 15)}</button>
          </form>
        </div>`;

      const scroll = h.el.querySelector("#chat-scroll");
      scroll.scrollTop = scroll.scrollHeight;

      const send = (text, reply) => {
        const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        thread.push({ sender: "shriti", text, time });
        draw();
        if (busy) return;
        busy = true;
        setTimeout(() => {
          draw(true);
          setTimeout(() => {
            thread.push({ sender: "piyu", text: reply, time });
            busy = false;
            draw();
          }, 900);
        }, 320);
        setTimeout(() => { busy = false; }, 60);
      };

      h.el.querySelectorAll("[data-reply]").forEach((b) => b.addEventListener("click", () => {
        const qr = c.quickReplies[Number(b.dataset.reply)];
        if (qr) send(qr.label, qr.reply);
      }));
      h.el.querySelector("#chat-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const input = h.el.querySelector("#chat-text");
        const text = input.value.trim();
        if (!text) return;
        input.value = "";
        const replies = [
          "Noted. Adding it to the official record, which is a note on my phone.",
          "That is a very you thing to say. I mean that as a compliment.",
          "I have no counterargument, so I will simply agree.",
          "Bold. I respect it. Please continue."
        ];
        send(text, replies[Math.floor(Math.random() * replies.length)]);
      });
    }
    draw();
  }

  /* ══════════════ 06 · FILES ══════════════ */
  function renderFiles(h, params = {}) {
    const files = ShritiStore.getContent().files;
    const folders = [...new Set(files.map((f) => f.folder))];
    let folder = folders[0] || "Shriti Files";
    let selected = params.fileId || (files.find((f) => f.folder === folder) || {}).id;

    if (params.fileId) {
      const found = files.find((f) => f.id === params.fileId);
      if (found) { folder = found.folder; selected = found.id; }
    }

    function draw() {
      const inFolder = files.filter((f) => f.folder === folder);
      const file = files.find((f) => f.id === selected) || inFolder[0];
      h.el.innerHTML = `
        <div class="finder">
          <aside class="fs-side">
            <span class="tiny-label">Places</span>
            ${folders.map((f) => `<button class="fs-item ${f === folder ? "is-on" : ""}" data-folder="${esc(f)}">${gl("folder", 13)}${esc(f)}</button>`).join("")}
          </aside>
          <div class="finder-main">
            <div class="finder-bar">
              <div class="crumbs">My Files <span>/</span> <b>${esc(folder)}</b></div>
              <span style="color:var(--ink-3)">${inFolder.length} item${inFolder.length === 1 ? "" : "s"}</span>
            </div>
            <div class="finder-list">
              ${inFolder.length ? inFolder.map((f) => `
                <button class="file-row ${f.id === selected ? "is-on" : ""}" data-file="${esc(f.id)}">
                  <span class="file-ic">${gl("doc", 18)}</span>
                  <span class="file-name">${esc(f.name)}</span>
                  <span class="file-kind">${esc(f.kind || "text")}</span>
                </button>`).join("") : `<div class="empty" style="margin:14px">${gl("folder", 30)}<b>This folder is empty</b></div>`}
            </div>
            ${file ? `
              <div class="file-preview">
                <div class="fp-head">
                  <span class="fp-name">${esc(file.name)}</span>
                  <span class="chip">${esc(file.folder)}</span>
                </div>
                <div class="fp-body">${esc(file.content)}</div>
              </div>` : ""}
          </div>
        </div>`;

      h.el.querySelectorAll("[data-folder]").forEach((b) => b.addEventListener("click", () => {
        folder = b.dataset.folder;
        const first = files.find((f) => f.folder === folder);
        selected = first ? first.id : null;
        draw();
      }));
      h.el.querySelectorAll("[data-file]").forEach((b) => b.addEventListener("click", () => { selected = b.dataset.file; draw(); }));
    }
    draw();
  }

  /* ══════════════ 07 · ARCADE ══════════════ */
  function renderArcade(h) {
    const best = readBest();
    function readBest() {
      try { return JSON.parse(localStorage.getItem("shritios_arcade_best") || "{}"); } catch { return {}; }
    }
    function saveBest(next) {
      try { localStorage.setItem("shritios_arcade_best", JSON.stringify(next)); } catch {}
    }
    function setBest(game, value) {
      const b = readBest();
      if (!b[game] || value > b[game]) { b[game] = value; saveBest(b); }
    }

    const games = [
      { id: "ttt", name: "Tic-Tac-Toe", desc: "Play the house bot. It is polite, but it cheats slightly.", best: "Draws: " + (best.ttt || 0), art: "linear-gradient(150deg,#f6c1d2,#c98fb0)" },
      { id: "mem", name: "Memory Match", desc: "Eight pairs. Your future self will forget the board.", best: "Best: " + (best.mem ? best.mem + " moves" : "—"), art: "linear-gradient(150deg,#cfc0ee,#9683c8)" },
      { id: "react", name: "Reaction Test", desc: "A green square. One chance to prove your reflexes.", best: "Best: " + (best.react ? best.react + " ms" : "—"), art: "linear-gradient(150deg,#b6dfcd,#7fb8a0)" },
      { id: "snake", name: "Mini Snake", desc: "Arrow keys, WASD or swipe. Eat the pink thing.", best: "Best: " + (best.snake || 0), art: "linear-gradient(150deg,#f7d8a9,#dfa86f)" }
    ];

    function menu() {
      h.el.innerHTML = `
        <div class="arcade">
          <div class="app-head">
            <div><h2>Arcade</h2><div class="sub">Four small games. No accounts, no ads, no skill required.</div></div>
            <span class="chip">Local high scores</span>
          </div>
          <div class="game-cards">
            ${games.map((g) => `
              <button class="game-card" data-game="${g.id}">
                <span class="gc-art" style="background:${g.art}">${g.id === "ttt" ? "✕ ○" : g.id === "mem" ? "◈ ◈" : g.id === "react" ? "⚡" : "▰ ▰"}</span>
                <span class="gc-body">
                  <span class="gc-name">${esc(g.name)}</span>
                  <span class="gc-desc">${esc(g.desc)}</span>
                  <span class="gc-best">${esc(g.best)}</span>
                </span>
              </button>`).join("")}
          </div>
        </div>`;
      h.el.querySelectorAll("[data-game]").forEach((b) => b.addEventListener("click", () => {
        const id = b.dataset.game;
        if (id === "ttt") ttt();
        if (id === "mem") memory();
        if (id === "react") reaction();
        if (id === "snake") snake();
      }));
    }

    function frame(title, stats, body) {
      h.el.innerHTML = `<div class="game">
        <div class="game-top">
          <button class="btn tiny" id="g-back">← Arcade</button>
          <div class="g-stat">${stats}</div>
        </div>
        <h2 style="font-family:var(--font-display);font-weight:400;font-size:20px">${esc(title)}</h2>
        ${body}
      </div>`;
      h.el.querySelector("#g-back").onclick = menu;
    }

    /* Tic-tac-toe */
    function ttt() {
      let board = Array(9).fill("");
      let msg = "Your move. You are ✕.";
      let over = false;
      let wins = 0;
      const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const winner = (b) => {
        for (const [a, c, d] of lines) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { mark: b[a], line: [a, c, d] };
        return null;
      };
      const drawBoard = () => {
        frame("Tic-Tac-Toe", `<span>Wins <b>${wins}</b></span>`, `
          <div class="g-msg">${esc(msg)}</div>
          <div class="ttt" role="grid">${board.map((v, i) => `<button class="ttt-cell ${v === "✕" ? "is-x" : v === "○" ? "is-o" : ""}" data-cell="${i}" aria-label="Cell ${i + 1}">${v}</button>`).join("")}</div>
          <button class="btn" id="ttt-reset">Start again</button>`);
        h.el.querySelectorAll("[data-cell]").forEach((c) => c.addEventListener("click", () => play(Number(c.dataset.cell))));
        h.el.querySelector("#ttt-reset").onclick = ttt;
      };
      function play(i) {
        if (over || board[i]) return;
        board[i] = "✕";
        const w = winner(board);
        if (w) { over = true; wins++; msg = "You win. The bot demands a rematch."; const b = readBest(); setBest("ttt", Math.max(b.ttt || 0, wins)); drawBoard(); return; }
        if (board.every(Boolean)) { over = true; msg = "A draw. Extremely mature of both of you."; drawBoard(); return; }
        botMove();
        const w2 = winner(board);
        if (w2) { over = true; msg = "The bot wins. It had help from a random number."; drawBoard(); return; }
        if (board.every(Boolean)) { over = true; msg = "A draw. Nobody loses, nobody wins."; }
        drawBoard();
      }
      function botMove() {
        const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        if (!empty.length) return;
        const find = (mark) => {
          for (const i of empty) {
            const test = board.slice();
            test[i] = mark;
            if (winner(test)) return i;
          }
          return null;
        };
        let pick = find("○");
        if (pick == null) pick = find("✕");
        if (pick == null && board[4] === "") pick = 4;
        if (pick == null) pick = empty[Math.floor(Math.random() * empty.length)];
        board[pick] = "○";
      }
      drawBoard();
      msg = "Your move. You are ✕.";
    }

    /* Memory */
    function memory() {
      const faces = ["✿", "☾", "♪", "✦", "❀", "☕", "❤", "☁"];
      const deck = [...faces, ...faces].sort(() => Math.random() - 0.5);
      let open = [];
      let done = [];
      let moves = 0;
      let lock = false;
      const paint = () => {
        frame("Memory Match", `<span>Moves <b>${moves}</b></span><span>Pairs <b>${done.length / 2}/8</b></span>`, `
          <div class="g-msg">${done.length === 16 ? "Cleared. Your future self is impressed." : "Find all eight pairs."}</div>
          <div class="mem">${deck.map((f, i) => `<button class="mem-card ${open.includes(i) || done.includes(i) ? "is-face" : ""} ${done.includes(i) ? "is-done" : ""}" data-mem="${i}" aria-label="Card ${i + 1}">${open.includes(i) || done.includes(i) ? f : ""}</button>`).join("")}</div>
          <button class="btn" id="mem-reset">New board</button>`);
        h.el.querySelector("#mem-reset").onclick = memory;
        h.el.querySelectorAll("[data-mem]").forEach((c) => c.addEventListener("click", () => flip(Number(c.dataset.mem))));
      };
      function finish() {
        const stored = readBest();
        if (!stored.mem || moves < stored.mem) { stored.mem = moves; saveBest(stored); }
      }
      function flip(i) {
        if (lock || open.includes(i) || done.includes(i)) return;
        open.push(i);
        paint();
        if (open.length === 2) {
          moves++;
          const [a, b] = open;
          if (deck[a] === deck[b]) {
            done.push(a, b);
            open = [];
            paint();
            if (done.length === 16) finish();
          } else {
            lock = true;
            h.later(() => { open = []; lock = false; paint(); }, 620);
          }
        }
      }
      paint();
    }

    /* Reaction */
    function reaction() {
      let phase = "idle";
      let start = 0;
      let wait = null;
      let result = "Click the panel to begin. Green means go.";
      const paint = () => {
        frame("Reaction Test", `<span>Best <b>${readBest().react || "—"} ms</b></span>`, `
          <div class="g-msg">${esc(result)}</div>
          <div class="react-pad ${phase === "wait" ? "is-wait" : phase === "go" ? "is-go" : ""}" id="react-pad">
            ${phase === "idle" ? "Click to start" : phase === "wait" ? "Wait for green…" : "GO"}
          </div>
          <p class="tiny-label" style="text-align:center">Early clicks count as a loss.</p>`);
        h.el.querySelector("#react-pad").onclick = tap;
        h.el.querySelector("#g-back").onclick = () => { clearTimeout(wait); menu(); };
      };
      function tap() {
        if (phase === "idle") {
          phase = "wait";
          result = "Steady…";
          paint();
          wait = setTimeout(() => { phase = "go"; start = performance.now(); result = "Now."; paint(); }, 1200 + Math.random() * 2200);
        } else if (phase === "wait") {
          clearTimeout(wait);
          phase = "idle";
          result = "Too early. The square was not ready either.";
          paint();
        } else {
          const ms = Math.round(performance.now() - start);
          phase = "idle";
          result = "Your reaction: " + ms + " ms. " + (ms < 220 ? "Suspiciously fast." : ms < 340 ? "Respectable." : "Reflexes loading.");
          const stored = readBest();
          if (!stored.react || ms < stored.react) { stored.react = ms; saveBest(stored); }
          paint();
        }
      }
      paint();
    }

    /* Snake */
    function snake() {
      const cell = 20;
      const cols = 20;
      const rows = 15;
      const w = cell * cols;
      const hgt = cell * rows;
      const board = `
        <div class="snake-wrap">
          <canvas class="snake-canvas" id="sn-canvas" width="${w}" height="${hgt}" aria-label="Snake game board"></canvas>
        </div>
        <div class="snake-dpad">
          <span class="sp"></span><button data-dir="up" aria-label="Up">▲</button><span class="sp"></span>
          <button data-dir="left" aria-label="Left">◀</button><button data-dir="down" aria-label="Down">▼</button><button data-dir="right" aria-label="Right">▶</button>
        </div>
        <p class="tiny-label">Arrow keys · WASD · swipe on the board</p>`;
      frame("Mini Snake", `<span>Score <b id="sn-score">0</b></span><span>Best <b>${readBest().snake || 0}</b></span>`, board);

      const canvas = h.el.querySelector("#sn-canvas");
      const ctx = canvas.getContext("2d");
      let body = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }];
      let dir = { x: 1, y: 0 };
      let nextDir = dir;
      let food = randomFood();
      let score = 0;
      let dead = false;
      let paused = false;

      function randomFood() {
        let p;
        do { p = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) }; }
        while (body.some((s) => s.x === p.x && s.y === p.y));
        return p;
      }
      function paint() {
        const dark = document.documentElement.getAttribute("data-theme") === "dark";
        ctx.clearRect(0, 0, w, hgt);
        ctx.fillStyle = dark ? "#241a2b" : "#fdf7f3";
        ctx.fillRect(0, 0, w, hgt);
        ctx.strokeStyle = dark ? "rgba(255,255,255,.05)" : "rgba(80,50,70,.06)";
        for (let x = 0; x < cols; x++) {
          ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, hgt); ctx.stroke();
        }
        for (let y = 0; y < rows; y++) {
          ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(w, y * cell); ctx.stroke();
        }
        ctx.fillStyle = "#c9597f";
        roundRect(food.x * cell + 4, food.y * cell + 4, cell - 8, cell - 8, 4);
        ctx.fill();
        body.forEach((s, i) => {
          ctx.fillStyle = i === 0 ? "#8a5fae" : "rgba(138,95,174," + Math.max(0.35, 1 - i * 0.05) + ")";
          roundRect(s.x * cell + 2.5, s.y * cell + 2.5, cell - 5, cell - 5, 5);
          ctx.fill();
        });
        if (dead) {
          ctx.fillStyle = "rgba(20,10,20,.6)";
          ctx.fillRect(0, 0, w, hgt);
          ctx.fillStyle = "#fff";
          ctx.font = "600 15px Jakarta, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("Tap or press to try again", w / 2, hgt / 2 + 5);
        }
        const scoreEl = h.el.querySelector("#sn-score");
        if (scoreEl) scoreEl.textContent = score;
      }
      function roundRect(x, y, rw, rh, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + rw, y, x + rw, y + rh, r);
        ctx.arcTo(x + rw, y + rh, x, y + rh, r);
        ctx.arcTo(x, y + rh, x, y, r);
        ctx.arcTo(x, y, x + rw, y, r);
        ctx.closePath();
      }
      function step() {
        if (dead || paused) return;
        dir = nextDir;
        const head = { x: (body[0].x + dir.x + cols) % cols, y: (body[0].y + dir.y + rows) % rows };
        if (body.slice(0, -1).some((s) => s.x === head.x && s.y === head.y)) {
          dead = true;
          const stored = readBest();
          if (score > (stored.snake || 0)) { stored.snake = score; saveBest(stored); }
          paint();
          return;
        }
        body.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score += 10;
          food = randomFood();
        } else body.pop();
        paint();
      }
      function turn(d) {
        if (dead) { restart(); return; }
        if (d === "up" && dir.y !== 1) nextDir = { x: 0, y: -1 };
        if (d === "down" && dir.y !== -1) nextDir = { x: 0, y: 1 };
        if (d === "left" && dir.x !== 1) nextDir = { x: -1, y: 0 };
        if (d === "right" && dir.x !== -1) nextDir = { x: 1, y: 0 };
      }
      function restart() {
        body = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }];
        dir = { x: 1, y: 0 }; nextDir = dir; score = 0; dead = false; food = randomFood(); paint();
      }
      const onKey = (e) => {
        const k = e.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
        if (k === "arrowup" || k === "w") turn("up");
        else if (k === "arrowdown" || k === "s") turn("down");
        else if (k === "arrowleft" || k === "a") turn("left");
        else if (k === "arrowright" || k === "d") turn("right");
        else if (k === " ") { if (dead) restart(); else paused = !paused; }
      };
      h.on(document, "keydown", onKey);
      h.every(step, 115);
      h.el.querySelectorAll("[data-dir]").forEach((b) => b.addEventListener("click", () => turn(b.dataset.dir)));
      let touchX = 0;
      let touchY = 0;
      canvas.addEventListener("pointerdown", (e) => { touchX = e.clientX; touchY = e.clientY; if (dead) restart(); });
      canvas.addEventListener("pointerup", (e) => {
        const dx = e.clientX - touchX;
        const dy = e.clientY - touchY;
        if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
        if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? "right" : "left");
        else turn(dy > 0 ? "down" : "up");
      });
      paint();
    }

    menu();
  }

  /* ══════════════ 08 · NOTES ══════════════ */
  function renderNotes(h) {
    const COLORS = {
      butter: "#fff3c4", blush: "#ffdce8", mint: "#d9efe4", lilac: "#e8e0fb", sky: "#dcecfa", paper: "#fdf8f0"
    };
    let editing = null;
    let draft = { title: "", body: "" };

    function notes() { return ShritiStore.getContent().notes; }

    function draw() {
      const list = notes();
      h.el.innerHTML = `
        <div class="notesapp">
          <div class="notes-bar">
            <div><h2>Notes</h2><div class="sub" style="font-size:11px;color:var(--ink-3)">${list.length} notes · saved in the system content</div></div>
            <div style="display:flex;gap:7px">
              <button class="btn primary" id="note-new">+ New note</button>
              <button class="btn" id="note-save" title="Open Studio to write notes into index.html">Save to project</button>
            </div>
          </div>
          <div class="notes-board">
            ${list.length ? list.map((n, i) => `
              <button class="note-card" data-note="${esc(n.id)}" style="--note-bg:${COLORS[n.color] || COLORS.butter};--tilt:${(i % 2 ? 0.8 : -0.9)}deg">
                <div class="nc-pin">${n.pinned ? "Pinned" : ""}</div>
                <div class="nc-t">${esc(n.title || "Untitled")}</div>
                <div class="nc-b">${esc(n.body || "")}</div>
                <div class="nc-d">${esc(n.date || "")}</div>
              </button>`).join("") : `<div class="empty">${gl("sparkle", 30)}<b>No notes yet</b><span>Make the first one.</span></div>`}
          </div>
        </div>`;
      h.el.querySelectorAll("[data-note]").forEach((b) => b.addEventListener("click", () => openEditor(b.dataset.note)));
      h.el.querySelector("#note-new").onclick = () => {
        const id = "n_" + Date.now();
        ShritiStore.mutate((d) => d.notes.unshift({ id, title: "", body: "", date: "Today", pinned: false, color: "blush" }));
        draw();
        openEditor(id);
      };
      h.el.querySelector("#note-save").onclick = () => {
        if (window.ShritiAdmin && window.ShritiAdmin.open) window.ShritiAdmin.open("notes");
        else ShritiOS.notify("Notes", "Notes live in this browser. Use Studio to write them permanently into the project.");
      };
    }

    function openEditor(id) {
      const note = notes().find((n) => n.id === id);
      if (!note) return;
      draft = { title: note.title, body: note.body };
      const overlay = document.createElement("div");
      overlay.className = "note-editor";
      overlay.innerHTML = `
        <div class="ne-top">
          <input class="ne-title" id="ne-title" value="${esc(note.title)}" placeholder="Untitled note">
          <button class="btn tiny" id="ne-close">Done</button>
        </div>
        <textarea class="ne-body" id="ne-body" placeholder="Write it down before it escapes…">${esc(note.body)}</textarea>
        <div class="ne-foot">
          <div style="display:flex;align-items:center;gap:8px">
            <span class="tiny-label">Paper</span>
            <div class="note-colors">${Object.keys(COLORS).map((k) => `<button data-color="${k}" class="${note.color === k ? "is-on" : ""}" style="background:${COLORS[k]}" aria-label="${k}"></button>`).join("")}</div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn tiny" id="ne-pin">${note.pinned ? "Unpin" : "Pin"}</button>
            <button class="btn tiny" id="ne-del">Delete</button>
          </div>
        </div>`;
      h.el.querySelector(".notesapp").appendChild(overlay);

      const title = overlay.querySelector("#ne-title");
      const body = overlay.querySelector("#ne-body");
      const persist = () => {
        ShritiStore.mutate((d) => {
          const n = d.notes.find((x) => x.id === id);
          if (!n) return;
          n.title = title.value;
          n.body = body.value;
        }, { silent: true });
      };
      title.addEventListener("input", persist);
      body.addEventListener("input", persist);
      overlay.querySelectorAll("[data-color]").forEach((b) => b.addEventListener("click", () => {
        ShritiStore.mutate((d) => { const n = d.notes.find((x) => x.id === id); if (n) n.color = b.dataset.color; });
        overlay.querySelectorAll("[data-color]").forEach((x) => x.classList.remove("is-on"));
        b.classList.add("is-on");
      }));
      overlay.querySelector("#ne-pin").onclick = () => {
        ShritiStore.mutate((d) => { const n = d.notes.find((x) => x.id === id); if (n) n.pinned = !n.pinned; });
        overlay.remove(); draw();
      };
      overlay.querySelector("#ne-del").onclick = () => {
        ShritiStore.mutate((d) => { d.notes = d.notes.filter((x) => x.id !== id); });
        overlay.remove(); draw();
        ShritiOS.notify("Notes", "Note deleted. The bin does not accept fictional notes.");
      };
      const close = () => { overlay.remove(); draw(); };
      overlay.querySelector("#ne-close").onclick = close;
      body.focus();
    }

    draw();
  }

  /* ══════════════ 09 · SHRITINET ══════════════ */
  function renderShritiNet(h, params = {}) {
    const sites = ShritiStore.getContent().shritinet;
    let url = params.url || (sites[0] && sites[0].url) || "shriti://home";

    function draw() {
      const site = sites.find((s) => s.url === url);
      h.el.innerHTML = `
        <div class="net">
          <div class="net-bar">
            <div class="net-dots"><i></i><i></i><i></i></div>
            <button class="btn tiny" id="net-home" aria-label="Home">Home</button>
            <div class="net-url"><span>●</span><input id="net-input" value="${esc(url)}" aria-label="Address" spellcheck="false"></div>
            <button class="btn tiny" id="net-go">Go</button>
          </div>
          <div class="net-tabs">
            ${sites.map((s) => `<button class="chip ${s.url === url ? "is-on" : ""}" data-url="${esc(s.url)}">${esc(s.title)}</button>`).join("")}
          </div>
          ${site ? `
            <div class="net-page">
              <div class="net-hero">
                <div class="net-host">${esc(site.url)} · ${esc(site.host || "shriti")}</div>
                <div class="net-h1">${esc(site.title)}</div>
                <p class="net-sum">${esc(site.summary)}</p>
              </div>
              <div class="net-content">
                <div class="net-body">${nl2br(site.content)}</div>
                <div class="net-links">
                  ${(site.links || []).map((l) => `<button class="chip" data-url="${esc(l)}">${esc((sites.find((s) => s.url === l) || {}).title || l)}</button>`).join("")}
                </div>
              </div>
            </div>` : `
            <div class="net-error">
              <div class="ne-code">404</div>
              <p style="margin-top:8px">There is no page at <b>${esc(url)}</b>.<br>This internet is small, but well curated.</p>
              <div class="net-links" style="justify-content:center">
                ${sites.slice(0, 4).map((s) => `<button class="chip" data-url="${esc(s.url)}">${esc(s.title)}</button>`).join("")}
              </div>
            </div>`}
        </div>`;

      const input = h.el.querySelector("#net-input");
      const go = () => {
        let next = input.value.trim().toLowerCase();
        if (!next) return;
        if (!next.includes("://")) next = "shriti://" + next.replace(/^shriti:\/\//, "");
        url = next;
        draw();
      };
      h.el.querySelector("#net-go").onclick = go;
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
      h.el.querySelector("#net-home").onclick = () => { url = sites[0].url; draw(); };
      h.el.querySelectorAll("[data-url]").forEach((b) => b.addEventListener("click", () => { url = b.dataset.url; draw(); }));
    }
    draw();
  }

  /* ══════════════ 10 · APP STORE ══════════════ */
  function renderAppStore(h) {
    const extras = ShritiStore.getContent().appStoreExtra;
    const installed = ShritiStore.getPrefs().installedExtras;

    function draw() {
      h.el.innerHTML = `
        <div class="store">
          <div class="store-hero">
            <div class="eyebrow">Curated by ${esc(ShritiStore.getContent().meta.creatorName)}</div>
            <h2>Small apps, good intentions.</h2>
            <p>Four extras, each built for a specific kind of evening. Install one and it appears on your desktop and in the dock.</p>
          </div>
          <div class="store-grid">
            ${extras.map((a) => {
              const on = installed.includes(a.id);
              return `
                <div class="store-card">
                  <div class="store-top">
                    <span class="store-ic">${icon(a.icon || a.id)}</span>
                    <div><div class="store-name">${esc(a.name)}</div><div class="store-cat">${esc(a.tag || "Extra")}</div></div>
                  </div>
                  <p class="store-desc">${esc(a.desc)}</p>
                  <div class="store-foot">
                    <span class="store-rate">★ ${esc(a.rating || "5.0")} · fictional</span>
                    <button class="btn ${on ? "" : "primary"} tiny" data-install="${esc(a.id)}">${on ? "Open" : "Install"}</button>
                  </div>
                </div>`;
            }).join("")}
          </div>
        </div>`;

      h.el.querySelectorAll("[data-install]").forEach((b) => b.addEventListener("click", () => {
        const id = b.dataset.install;
        const prefs = ShritiStore.getPrefs();
        if (prefs.installedExtras.includes(id)) { ShritiOS.openApp(id); return; }
        b.textContent = "Installing…";
        b.disabled = true;
        setTimeout(() => {
          ShritiStore.setPrefs({ installedExtras: [...prefs.installedExtras, id] });
          ShritiOS.renderSurfaces();
          ShritiOS.notify("Installed", (extras.find((x) => x.id === id) || {}).name + " is on the desktop.", id);
          const next = ShritiStore.getPrefs().installedExtras;
          installed.length = 0;
          next.forEach((x) => installed.push(x));
          draw();
        }, 620);
      }));
    }
    draw();
  }

  /* ══════════════ 11 · SETTINGS ══════════════ */
  function renderSettings(h, params = {}) {
    let tab = params.tab || "appearance";
    let target = params.target || "desktop";

    const tabsList = [
      ["appearance", "Appearance"], ["wallpaper", "Wallpaper"], ["sound", "Sound & motion"],
      ["desktop", "Desktop"], ["about", "About system"]
    ];

    function draw() {
      const prefs = ShritiStore.getPrefs();
      const c = ShritiStore.getContent();
      h.el.innerHTML = `
        <div class="settings">
          <aside class="set-side">
            ${tabsList.map(([id, label]) => `<button class="set-item ${tab === id ? "is-on" : ""}" data-tab="${id}">${label}</button>`).join("")}
          </aside>
          <div class="set-main" id="set-main"></div>
        </div>`;
      h.el.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; draw(); }));
      const main = h.el.querySelector("#set-main");
      if (tab === "appearance") main.innerHTML = appearance(prefs, c);
      if (tab === "wallpaper") main.innerHTML = wallpaper(prefs, c);
      if (tab === "sound") main.innerHTML = sound(prefs);
      if (tab === "desktop") main.innerHTML = desktop(prefs);
      if (tab === "about") main.innerHTML = about(c, prefs);
      wire(prefs, c);
    }

    function appearance(prefs) {
      return `
        <h2>Appearance</h2>
        <p class="set-lead">Two moods, five accents. Everything responds immediately.</p>
        <div class="set-group">
          <span class="tiny-label">Mode</span>
          <div class="set-row">
            <div><div class="sr-t">Light or dark</div><div class="sr-s">Dark mode also dims the glass.</div></div>
            <div class="seg">
              <button class="${prefs.theme === "light" ? "is-on" : ""}" data-theme-set="light">Light</button>
              <button class="${prefs.theme === "dark" ? "is-on" : ""}" data-theme-set="dark">Dark</button>
            </div>
          </div>
          <div class="set-row">
            <div><div class="sr-t">Accent</div><div class="sr-s">One colour, used sparingly.</div></div>
            <div class="acc-swatches">
              ${[["rose", "#c9597f"], ["plum", "#8560b8"], ["champagne", "#b1864f"], ["mint", "#4f8f7a"], ["sky", "#4f7fa8"]].map(([id, hex]) => `
                <button class="acc-swatch ${prefs.accent === id ? "is-on" : ""}" style="background:${hex}" data-accent-set="${id}" aria-label="${id}"></button>`).join("")}
            </div>
          </div>
          <div class="set-row">
            <div><div class="sr-t">24-hour clock</div><div class="sr-s">For people who like precision.</div></div>
            <button class="switch ${prefs.clock24 ? "is-on" : ""}" data-pref="clock24" aria-label="24-hour clock"></button>
          </div>
        </div>`;
    }

    function wallpaper(prefs, c) {
      const chosen = target === "desktop" ? prefs.wallpaper : prefs.lockWallpaper;
      const scale = target === "desktop" ? prefs.wpScale : prefs.lockScale;
      const blur = target === "desktop" ? prefs.wpBlur : prefs.lockBlur;
      const dim = target === "desktop" ? prefs.wpDim : prefs.lockDim;
      const px = target === "desktop" ? prefs.wpPosX : prefs.lockPosX;
      const py = target === "desktop" ? prefs.wpPosY : prefs.lockPosY;
      return `
        <h2>Wallpaper</h2>
        <p class="set-lead">Seven built-in papers. Import your own photographs and they are copied into <b>assets/wallpapers</b> in the project.</p>
        <div class="set-group">
          <div class="set-row" style="padding-top:0">
            <div class="seg">
              <button class="${target === "desktop" ? "is-on" : ""}" data-target="desktop">Desktop</button>
              <button class="${target === "lock" ? "is-on" : ""}" data-target="lock">Lock screen</button>
            </div>
            <span class="tiny-label" id="wp-import-hint">${window.showDirectoryPicker ? "Chrome can copy files" : "Import needs Chrome"}</span>
          </div>
          <div class="wall-grid">
            ${c.wallpapers.map((w) => `
              <div class="wall-card">
                <span class="wall-thumb ${prefs.wallpaper === w.id ? "is-desktop" : ""} ${prefs.lockWallpaper === w.id ? "is-lock" : ""}" style="background-image:url('${esc(w.value)}')"></span>
                <div class="wall-info">
                  <span class="wall-name" title="${esc(w.name)}">${esc(w.name)}</span>
                </div>
                <div class="wall-actions">
                  <button data-wall-set="${esc(w.id)}" data-for="desktop" title="Set as desktop">Desktop</button>
                  <button data-wall-set="${esc(w.id)}" data-for="lock" title="Set as lock screen">Lock</button>
                  ${w.builtin ? "" : `<button data-wall-del="${esc(w.id)}" title="Remove from list">✕</button>`}
                </div>
              </div>`).join("")}
            <button class="wall-import" id="wp-import"><span>+</span><span>Import photo</span></button>
          </div>
          ${chosen ? `
          <div class="wall-editor">
            <div class="tiny-label" style="margin-bottom:8px">Framing · ${target === "desktop" ? "desktop" : "lock screen"}</div>
            <div class="we-grid">
              <label class="we-row"><span>Scale</span><input class="range" type="range" min="100" max="170" value="${scale}" data-wp-slider="scale"></label>
              <label class="we-row"><span>Blur</span><input class="range" type="range" min="0" max="24" value="${blur}" data-wp-slider="blur"></label>
              <label class="we-row"><span>Dim</span><input class="range" type="range" min="0" max="65" value="${dim}" data-wp-slider="dim"></label>
              <div class="we-row"><span>Focus</span>
                <div class="focus-grid">
                  ${[0, 50, 100].map((y) => [0, 50, 100].map((x) => `<button data-focus="${x}-${y}" class="${x === px && y === py ? "is-on" : ""}" aria-label="Focus ${x} ${y}"></button>`).join("")).join("")}
                </div>
              </div>
            </div>
          </div>` : ""}
          <p class="set-note"><b>Note:</b> imported wallpapers are copied into the connected project folder and saved to <b>index.html</b> when you press Save in Studio. They survive a refresh and a restart.</p>
        </div>`;
    }

    function sound(prefs) {
      return `
        <h2>Sound & motion</h2>
        <p class="set-lead">Small clicks, quiet hums, and one chime for unlocking.</p>
        <div class="set-group">
          <div class="set-row"><div><div class="sr-t">Interface sounds</div><div class="sr-s">A soft click when things open.</div></div><button class="switch ${prefs.sounds ? "is-on" : ""}" data-pref="sounds" aria-label="Sounds"></button></div>
          <div class="set-row"><div><div class="sr-t">Reduce motion</div><div class="sr-s">Turns off glides and springs. Nothing else changes.</div></div><button class="switch ${prefs.reducedMotion ? "is-on" : ""}" data-pref="reducedMotion" aria-label="Reduce motion"></button></div>
          <div class="set-row"><div><div class="sr-t">Volume</div><div class="sr-s">Applies to music and system sounds.</div></div><input class="range" type="range" min="0" max="1" step="0.02" value="${prefs.volume}" id="set-vol" style="width:130px"></div>
        </div>`;
    }

    function desktop(prefs) {
      return `
        <h2>Desktop</h2>
        <p class="set-lead">How the workspace behaves when you are the only user.</p>
        <div class="set-group">
          <div class="set-row"><div><div class="sr-t">Dock size</div><div class="sr-s">${prefs.dockSize}px icons</div></div><input class="range" type="range" min="42" max="64" value="${prefs.dockSize}" id="set-dock-size" style="width:130px"></div>
          <div class="set-row"><div><div class="sr-t">Dock magnification</div><div class="sr-s">Icons grow as the pointer passes.</div></div><button class="switch ${prefs.dockMagnify ? "is-on" : ""}" data-pref="dockMagnify" aria-label="Magnification"></button></div>
          <div class="set-row"><div><div class="sr-t">Widgets</div><div class="sr-s">Calendar, music, photo and the daily vibe.</div></div><button class="switch ${prefs.showWidgets ? "is-on" : ""}" data-pref="showWidgets" aria-label="Widgets"></button></div>
          <div class="set-row"><div><div class="sr-t">Brightness</div><div class="sr-s">A soft veil over the screen.</div></div><input class="range" type="range" min="40" max="100" value="${prefs.brightness}" id="set-bright" style="width:130px"></div>
        </div>
        <button class="btn" id="set-reset">Reset every preference</button>`;
    }

    function about(c, prefs) {
      return `
        <h2>About this system</h2>
        <p class="set-lead">${esc(c.meta.osName)} ${esc(c.meta.version)} · ${esc(c.meta.edition)}</p>
        <div class="panel" style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;justify-content:space-between;font-size:12px"><span>Owner</span><b>${esc(c.meta.ownerName)}</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px"><span>Built by</span><b>${esc(c.meta.creatorName)}</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px"><span>Users</span><b>Exactly one</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px"><span>Extras installed</span><b>${prefs.installedExtras.length}</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px"><span>Wallpapers</span><b>${c.wallpapers.length}</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px"><span>Storage</span><b>Sentimental</b></div>
        </div>
        <p class="set-note">${esc(c.meta.footerNote)}</p>`;
    }

    function wire(prefs) {
      const main = h.el.querySelector("#set-main");
      const setPref = (patch) => { ShritiStore.setPrefs(patch); ShritiOS.applyPreferences(); draw(); };
      main.querySelectorAll("[data-theme-set]").forEach((b) => b.onclick = () => setPref({ theme: b.dataset.themeSet }));
      main.querySelectorAll("[data-accent-set]").forEach((b) => b.onclick = () => setPref({ accent: b.dataset.accentSet }));
      main.querySelectorAll("[data-pref]").forEach((b) => b.onclick = () => {
        const key = b.dataset.pref;
        setPref({ [key]: !prefs[key] });
      });
      main.querySelectorAll("[data-target]").forEach((b) => b.onclick = () => { target = b.dataset.target; draw(); });
      main.querySelectorAll("[data-wall-set]").forEach((b) => b.onclick = () => {
        const p = b.dataset.for === "desktop" ? { wallpaper: b.dataset.wallSet } : { lockWallpaper: b.dataset.wallSet };
        setPref(p);
        ShritiOS.notify("Wallpaper", "Applied to the " + (b.dataset.for === "desktop" ? "desktop" : "lock screen") + ".");
      });
      main.querySelectorAll("[data-wall-del]").forEach((b) => b.onclick = () => {
        const id = b.dataset.wallDel;
        ShritiStore.mutate((d) => { d.wallpapers = d.wallpapers.filter((w) => w.id !== id); });
        if (prefs.wallpaper === id) ShritiStore.setPrefs({ wallpaper: ShritiStore.getContent().wallpapers[0].id });
        ShritiOS.applyPreferences();
        draw();
      });
      main.querySelectorAll("[data-wp-slider]").forEach((input) => {
        const kind = input.dataset.wpSlider;
        input.oninput = () => {
          const v = Number(input.value);
          const p = {};
          if (target === "desktop") p[kind === "scale" ? "wpScale" : kind === "blur" ? "wpBlur" : "wpDim"] = v;
          else p[kind === "scale" ? "lockScale" : kind === "blur" ? "lockBlur" : "lockDim"] = v;
          ShritiStore.setPrefs(p);
          ShritiOS.applyPreferences();
        };
      });
      main.querySelectorAll("[data-focus]").forEach((b) => b.onclick = () => {
        const [x, y] = b.dataset.focus.split("-").map(Number);
        const p = target === "desktop" ? { wpPosX: x, wpPosY: y } : { lockPosX: x, lockPosY: y };
        setPref(p);
      });
      const imp = main.querySelector("#wp-import");
      if (imp) imp.onclick = async () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = async () => {
          const file = input.files && input.files[0];
          if (!file) return;
          await ShritiOS.importWallpaper(file, target);
          draw();
        };
        input.click();
      };
      const vol = main.querySelector("#set-vol");
      if (vol) vol.oninput = () => ShritiStore.setPrefs({ volume: Number(vol.value), sounds: prefs.sounds });
      const dockSize = main.querySelector("#set-dock-size");
      if (dockSize) dockSize.oninput = () => {
        ShritiStore.setPrefs({ dockSize: Number(dockSize.value) });
        ShritiOS.renderSurfaces();
      };
      const bright = main.querySelector("#set-bright");
      if (bright) bright.oninput = () => { ShritiOS.setBrightness(Number(bright.value)); };
      const reset = main.querySelector("#set-reset");
      if (reset) reset.onclick = () => {
        localStorage.removeItem("shritios_prefs_v3");
        ShritiOS.applyPreferences();
        ShritiOS.renderSurfaces();
        draw();
        ShritiOS.notify("Settings", "Preferences reset. Content untouched.");
      };
    }

    draw();
  }

  /* ══════════════ 12 · RECYCLE BIN ══════════════ */
  function renderRecycle(h) {
    function draw() {
      const c = ShritiStore.getContent();
      const items = c.recycleBin;
      h.el.innerHTML = `
        <div class="bin">
          <div class="app-head">
            <div><h2>Recycle Bin</h2><div class="sub">${items.length} rejected idea${items.length === 1 ? "" : "s"}. All harmless.</div></div>
          </div>
          ${items.length ? `<div class="bin-list">
            ${items.map((item, i) => `
              <div class="bin-row" style="animation-delay:${i * 40}ms">
                <span class="bi-ic">${gl("doc", 14)}</span>
                <div><div class="bi-n">${esc(item.name)}</div><div class="bi-r">${esc(item.reason)}</div></div>
                <button class="btn tiny" data-restore="${esc(item.id)}">Put back</button>
              </div>`).join("")}
          </div>
          <div class="bin-foot">
            <span class="tiny-label">Restored files reappear in My Files.</span>
            <button class="btn" id="bin-empty">Empty bin</button>
          </div>` : `<div class="empty">${gl("trash", 30)}<b>The bin is empty</b><span>You have become very decisive.</span></div>`}
        </div>`;

      h.el.querySelectorAll("[data-restore]").forEach((b) => b.onclick = () => {
        const id = b.dataset.restore;
        let restored = null;
        ShritiStore.mutate((d) => {
          const i = d.recycleBin.findIndex((x) => x.id === id);
          if (i < 0) return;
          restored = d.recycleBin.splice(i, 1)[0];
          d.files.push({ id: "f_" + Date.now(), folder: "Shriti Files", name: restored.name, kind: "text", content: restored.content });
        });
        ShritiOS.renderSurfaces();
        if (restored && restored.name === "Secret_Compliment.txt") ShritiOS.notify("Found", ShritiStore.getContent().easterEggs.restoreSecret, "recycle");
        else ShritiOS.notify("Restored", (restored ? restored.name : "File") + " is back in My Files.");
        draw();
      });
      const empty = h.el.querySelector("#bin-empty");
      if (empty) empty.onclick = () => {
        if (!confirm("Empty the bin? These are fictional files, but still.")) return;
        ShritiStore.mutate((d) => { d.recycleBin = []; });
        draw();
        ShritiOS.renderSurfaces();
      };
    }
    draw();
  }

  /* ══════════════ 13 · LETTERS ══════════════ */
  function renderLetters(h, params = {}) {
    const letters = ShritiStore.getContent().letters;
    let idx = Math.min(letters.length - 1, Math.max(0, Number(params.index) || 0));
    if (!letters.length) {
      h.el.innerHTML = `<div class="view"><div class="empty">${gl("sparkle", 30)}<b>No letters yet</b><span>Write one in Studio → Letters.</span></div></div>`;
      return;
    }
    function draw() {
      const letter = letters[idx];
      h.el.innerHTML = `
        <div class="letters">
          <aside class="letters-rail">
            <span class="tiny-label" style="display:block;margin:0 8px 8px">From ${esc(ShritiStore.getContent().meta.creatorName)}</span>
            ${letters.map((l, i) => `
              <button class="letter-tab ${i === idx ? "is-on" : ""}" data-letter="${i}">
                <div class="lt-date">${esc(l.date || "Letter")}</div>
                <div class="lt-title">${esc(l.title)}</div>
                <div class="lt-open">${esc(l.open || "Read")}</div>
              </button>`).join("")}
          </aside>
          <div class="letter-desk">
            <article class="letter-paper">
              <div class="lp-head"><span>${esc(letter.date || "")}</span><span>For ${esc(ShritiStore.getContent().meta.ownerName)}</span></div>
              <h3 class="lp-title">${esc(letter.title)}</h3>
              <div class="lp-body">${nl2br(letter.body)}</div>
              <div class="lp-sign">— ${esc(ShritiStore.getContent().meta.creatorName)}</div>
              <button class="lp-seal" id="lp-seal" aria-label="Press the seal">S</button>
            </article>
          </div>
        </div>`;

      h.el.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => { idx = Number(b.dataset.letter); draw(); });
      h.el.querySelector("#lp-seal").onclick = () => {
        const seal = h.el.querySelector("#lp-seal");
        seal.style.transform = "scale(1.25)";
        seal.style.transition = "transform .25s var(--ease-spring)";
        setTimeout(() => { seal.style.transform = ""; }, 240);
        ShritiOS.chime(880);
        ShritiOS.notify("Sealed", "Consider it officially delivered.");
      };
    }
    draw();
  }

  /* ══════════════ 14 · MOOD JAR ══════════════ */
  function renderMoodJar(h) {
    const prompts = [
      "Drink a glass of water. Right now. This one is not a joke.",
      "Put on the song you would never admit you like, and listen to all of it.",
      "Stand up, stretch, look out of the nearest window for twenty seconds.",
      "Send one message to someone you have been meaning to reply to.",
      "Write down the thing that is bothering you, then write one tiny next step.",
      "Tidy exactly one surface. Not the whole room. One surface.",
      "Take the longer route to wherever you are going next.",
      "Say no to one thing today, politely, with no explanation.",
      "Make the drink you always order, at home, badly.",
      "Close three tabs. You will not miss them.",
      "Put your phone in another room for eleven minutes.",
      "Do nothing, on purpose, until the kettle boils."
    ];
    let drawn = 0;

    function draw(text) {
      h.el.innerHTML = `
        <div class="jar-app" id="jar-app">
          <span class="eyebrow">Small useful prompt</span>
          <div class="jar" id="jar" role="button" tabindex="0" aria-label="Shake the jar">
            <div class="jar-lid"></div>
            <div class="jar-body">
              <div class="jar-glow"></div>
              ${[[18, 50, -8], [64, 74, 12], [40, 96, 4], [76, 112, -14], [30, 132, 7], [58, 146, -3]].map(([x, y, r]) => `<div class="jar-note" style="left:${x}px;top:${y}px;transform:rotate(${r}deg)"></div>`).join("")}
            </div>
          </div>
          <div class="jar-result" id="jar-result">${esc(text || "Shake the jar. Take what you get.")}</div>
          <button class="btn primary" id="jar-draw">Draw a prompt</button>
          <span class="tiny-label">${drawn} drawn this session</span>
        </div>`;

      const shake = h.el.querySelector("#jar-app");
      const result = h.el.querySelector("#jar-result");
      const pick = () => {
        drawn++;
        const next = prompts[Math.floor(Math.random() * prompts.length)];
        shake.classList.add("is-shaking");
        setTimeout(() => {
          shake.classList.remove("is-shaking");
          draw(next);
          if (drawn === 7) ShritiOS.notify("Mood Jar", ShritiStore.getContent().easterEggs.jarSecret, "moodjar");
        }, 480);
      };
      h.el.querySelector("#jar").onclick = pick;
      h.el.querySelector("#jar").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } };
      h.el.querySelector("#jar-draw").onclick = pick;
    }
    draw();
  }

  /* ══════════════ 15 · SKETCHPAD ══════════════ */
  function renderSketchpad(h) {
    const colors = ["#2f2334", "#c9597f", "#8560b8", "#4f8f7a", "#b1864f", "#4f7fa8"];
    h.el.innerHTML = `
      <div class="sketch">
        <div class="sk-tools">
          <div class="sk-colors">${colors.map((c, i) => `<button data-color="${c}" class="${i === 0 ? "is-on" : ""}" style="background:${c}" aria-label="Colour ${i + 1}"></button>`).join("")}</div>
          <input class="range" type="range" id="sk-size" min="1" max="18" value="3" style="width:86px" aria-label="Brush size">
          <span class="tiny-label" id="sk-size-label">3 px</span>
          <div style="margin-left:auto;display:flex;gap:6px">
            <button class="btn tiny" id="sk-undo">Undo</button>
            <button class="btn tiny" id="sk-clear">Clear</button>
            <button class="btn tiny" id="sk-save">Save PNG</button>
          </div>
        </div>
        <div class="sk-canvas-wrap"><canvas class="sk-canvas" id="sk-canvas"></canvas></div>
      </div>`;

    const wrap = h.el.querySelector(".sk-canvas-wrap");
    const canvas = h.el.querySelector("#sk-canvas");
    const ctx = canvas.getContext("2d");
    let color = colors[0];
    let size = 3;
    let drawing = false;
    let last = null;
    const history = [];

    let w = 1;
    let hgt = 1;

    function paper() {
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(0, 0, w, hgt);
      ctx.strokeStyle = "rgba(201, 89, 127, 0.05)";
      ctx.lineWidth = 1;
      for (let y = 26; y < hgt; y += 26) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }

    function fit() {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(rect.width));
      hgt = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hgt * dpr);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paper();
    }

    function clear() {
      paper();
      history.length = 0;
    }

    function snapshot() {
      try { history.push(ctx.getImageData(0, 0, canvas.width, canvas.height)); } catch {}
      if (history.length > 14) history.shift();
    }
    function pos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function strokeTo(p) {
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    requestAnimationFrame(() => { fit(); clear(); });

    canvas.addEventListener("pointerdown", (e) => {
      drawing = true;
      snapshot();
      canvas.setPointerCapture(e.pointerId);
      last = pos(e);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = pos(e);
      strokeTo(p);
      last = p;
    });
    const stop = () => { if (drawing) { drawing = false; history.push(true); } };
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointerleave", stop);

    h.el.querySelectorAll("[data-color]").forEach((b) => b.onclick = () => {
      color = b.dataset.color;
      h.el.querySelectorAll("[data-color]").forEach((x) => x.classList.remove("is-on"));
      b.classList.add("is-on");
    });
    const sizeInput = h.el.querySelector("#sk-size");
    sizeInput.oninput = () => { size = Number(sizeInput.value); h.el.querySelector("#sk-size-label").textContent = size + " px"; };
    h.el.querySelector("#sk-clear").onclick = () => { clear(); };
    h.el.querySelector("#sk-undo").onclick = () => {
      const lastFrame = history.pop();
      if (!lastFrame) { ShritiOS.notify("Sketchpad", "Nothing to undo yet."); return; }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.putImageData(lastFrame, 0, 0);
      ctx.restore();
    };
    h.el.querySelector("#sk-save").onclick = () => {
      const a = document.createElement("a");
      a.download = "shritios-sketch.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
      ShritiOS.notify("Sketchpad", "Saved as a PNG on your computer.");
    };
    let resizeTimer = null;
    h.on(window, "resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { fit(); }, 220);
    });
  }

  /* ══════════════ 16 · MYSTERY BOX ══════════════ */
  function renderMystery(h) {
    const reveals = [
      "You have won one (1) sincere compliment, redeemable immediately.",
      "Inside: a coupon for leaving a party early with no explanation.",
      "Inside: confirmation that you were right about that thing.",
      "Inside: nothing. The box is empty. The box is the gift.",
      "Inside: a note reading \"Piyu spent four hours on the dock.\""
    ];
    let opened = false;
    let message = "The box is closed. It has been closed for some time.";
    function draw() {
      h.el.innerHTML = `
        <div class="mystery-app">
          <span class="eyebrow">Classified extra</span>
          <div class="gift ${opened ? "is-open" : ""}" id="gift" role="button" tabindex="0" aria-label="Open the mystery box">
            <div class="g-box"></div><div class="g-ribbon"></div><div class="g-lid"></div>
          </div>
          <div class="mystery-line">${esc(message)}</div>
          <button class="btn primary" id="gift-btn">${opened ? "Open something else" : "Open the box"}</button>
          <span class="tiny-label">Contents may be sentimental</span>
        </div>`;
      const open = () => {
        opened = true;
        message = reveals[Math.floor(Math.random() * reveals.length)];
        draw();
        ShritiOS.chime(660);
      };
      h.el.querySelector("#gift").onclick = open;
      h.el.querySelector("#gift").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
      h.el.querySelector("#gift-btn").onclick = open;
    }
    draw();
  }

  return { render, META, esc, fmt };
})();
