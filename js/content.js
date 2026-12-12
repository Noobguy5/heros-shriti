/* ══════════════════════════════════════════════════════════════
   ShritiOS — content model, preferences and the shared store.
   Everything the Studio edits lives in this object, and is written
   back into index.html by js/admin.js.
   ══════════════════════════════════════════════════════════════ */

window.DEFAULT_SHRITIOS_CONTENT = {
  meta: {
    osName: "ShritiOS",
    version: "3.0",
    edition: "Personal Edition",
    ownerName: "Shriti",
    creatorName: "Piyu",
    avatarUrl: "",
    tagline: "A whole operating system. Built for one person.",
    greeting: "Welcome back",
    lockLine: "Everything is where you left it. Mostly.",
    footerNote: "Built by Piyu, for Shriti."
  },

  bootMessages: [
    "Waking the kernel gently…",
    "Arranging the flowers…",
    "Calibrating main-character energy…",
    "Checking that the dock looks expensive…",
    "Finding the song that matches your mood…",
    "Hiding Piyu's unfinished folders…",
    "Ready. Welcome back."
  ],

  about: {
    headline: "Official ShritiOS User Profile",
    tagline: "Certified overthinker. Part-time philosopher. Full-time main character.",
    bio: "This is the personal edition of ShritiOS, assembled by Piyu because a normal birthday card felt too small. It runs on good playlists, sudden opinions, and a suspicious amount of tea. Everything here is fictional, apart from the affection — that part is real.",
    traits: [
      { id: "t1", label: "Chaotic calm", detail: "Somehow under pressure and completely unbothered at the same time." },
      { id: "t2", label: "Playlist curator", detail: "Has a song for every mood, including ones that do not have names yet." },
      { id: "t3", label: "Sharp observer", detail: "Notices the detail everyone else walked past twice." },
      { id: "t4", label: "Snack strategist", detail: "Always knows where the good food is. Never reveals the map." },
      { id: "t5", label: "Night owl", detail: "Peak productivity arrives ten minutes before bedtime." }
    ],
    stats: [
      { label: "Sarcasm bandwidth", value: 96 },
      { label: "Overthinking engine", value: 89 },
      { label: "Vibe accuracy", value: 99 },
      { label: "Morning enthusiasm", value: 18 }
    ],
    observations: [
      "Says \"five more minutes\". The definition of a minute is still under review.",
      "Can turn a two-minute story into a director's cut with bonus scenes.",
      "Will claim not to care, then quietly care more than anyone in the room.",
      "Reads the whole menu, then orders the same thing as last time."
    ]
  },

  photos: [
    { id: "p1", src: "", album: "Favourites", caption: "Placeholder — import a photo in Studio" },
    { id: "p2", src: "", album: "Favourites", caption: "Placeholder — golden hour, eventually" },
    { id: "p3", src: "", album: "Memories", caption: "Placeholder — a weekend worth keeping" },
    { id: "p4", src: "", album: "Memories", caption: "Placeholder — unfiltered and unbothered" },
    { id: "p5", src: "", album: "Random", caption: "Placeholder — evidence of something silly" },
    { id: "p6", src: "", album: "Random", caption: "Placeholder — look at that sky" }
  ],

  videos: [
    { id: "v1", title: "Welcome to ShritiOS", desc: "A very short tour of a very personal operating system.", duration: "0:45", src: "", thumb: "", collection: "Featured" },
    { id: "v2", title: "The Making Of", desc: "Piyu, several tabs deep, insisting it will be finished tonight.", duration: "1:20", src: "", thumb: "", collection: "Memories" },
    { id: "v3", title: "Unedited Footage", desc: "Nothing happens for four minutes. It is very relaxing.", duration: "4:02", src: "", thumb: "", collection: "Memories" }
  ],

  music: [
    { id: "m1", title: "Midnight Lavender", artist: "ShritiOS Radio", src: "", art: "", duration: "3:18" },
    { id: "m2", title: "Coffee Shop Static", artist: "Lo-Fi Piyu", src: "", art: "", duration: "2:44" },
    { id: "m3", title: "Sunday Drive", artist: "Velvet Echo", src: "", art: "", duration: "3:52" }
  ],

  messages: [
    { id: "msg1", sender: "piyu", text: "You found it. This whole operating system is yours.", time: "09:41" },
    { id: "msg2", sender: "piyu", text: "Start with Letters. Then the wallpapers. Then please do not reorganise my folders.", time: "09:42" },
    { id: "msg3", sender: "piyu", text: "Also: the bin is full of rejected ideas. You will enjoy them.", time: "09:42" }
  ],

  quickReplies: [
    { label: "This is actually impressive", reply: "Please say that again when Piyu is in the room." },
    { label: "Why so many animations?", reply: "Because a sudden window is a jump scare. A well-timed glide is a greeting." },
    { label: "What is in the bin?", reply: "My first three designs for this screen. They were beige." },
    { label: "Can I break anything?", reply: "You can close every window. The wallpapers will forgive you." }
  ],

  letters: [
    {
      id: "l1",
      date: "On opening day",
      title: "You are reading this, so it worked",
      open: "Start here",
      body: "Some people get flowers. You got a whole operating system, which is honestly harder to wrap.\n\nEverything you need is in the dock. Letters, photos, the games Piyu swore were easy to build, and a bin full of ideas that did not survive the review process.\n\nIf anything looks odd, that is a feature. If anything looks broken, close it and open it again. That is also a feature."
    },
    {
      id: "l2",
      date: "For the slow days",
      title: "Open when you need a small win",
      open: "A quiet one",
      body: "This one has no jokes in it, mostly.\n\nOn days when everything feels like a list, remember that rest is not a reward you have to earn first. It is part of the plan. So is staring at nothing for a while. So is closing this window and doing something else entirely.\n\nThe system will be here when you get back. It does not keep score."
    },
    {
      id: "l3",
      date: "A useless fact",
      title: "Exactly one piece of nonsense",
      open: "Just silly",
      body: "Honey never spoils. Archaeologists have opened four-thousand-year-old jars and found perfectly edible honey, which raises the question of who was brave enough to try it first.\n\nThis has nothing to do with you, or with this operating system, or with anything at all. Piyu simply wanted one page that was only daft.\n\nYou are welcome."
    }
  ],

  files: [
    { id: "f1", folder: "Shriti Files", name: "Welcome_Readme.txt", kind: "text", content: "Welcome to your own filesystem, Shriti.\n\nEverything in here is fictional, which is the fun part. Edit any of it in Studio." },
    { id: "f2", folder: "Classified Documents", name: "Snack_Depot_Level5.txt", kind: "text", content: "CLASSIFIED — LEVEL 5\n\nLocation of the good snacks: ████████.\nBackup location: ████████.\nEmergency location: the drawer you always check." },
    { id: "f3", folder: "Personality Reports", name: "2AM_Energy_Audit.txt", kind: "report", content: "Sleepiness: 0%\nLife-reorganisation urge: 100%\nTabs open: 14\nTabs remembered: 3\n\nRecommendation: sleep. Expected compliance: low." },
    { id: "f4", folder: "Random Discoveries", name: "Find_Me_42.txt", kind: "secret", content: "You found a hidden file. Excellent instincts.\n\nTry clicking the ShritiOS logo in the menu bar five times. Then open Settings and look at the wallpapers." },
    { id: "f5", folder: "Definitely Not Secret", name: "Piyu_Dev_Log.txt", kind: "log", content: "Day 1: Had an idea. It was great.\nDay 2: Rebuilt the dock. It is now 2px taller.\nDay 3: Added one more animation. Then another.\nDay 6: The wallpapers work. This is the best day of my life." },
    { id: "f6", folder: "Unnecessary Documents", name: "List_Of_Things.txt", kind: "text", content: "1. Coffee\n2. More coffee\n3. Pretend to be productive\n4. Look at the wallpaper\n5. Repeat" }
  ],

  notes: [
    { id: "n1", title: "Things to explore", body: "Look at all six wallpapers\nPlay one round of nothing in the Arcade\nRead the middle letter last\nChange the accent colour to see what breaks", date: "Opening day", pinned: true, color: "butter" },
    { id: "n2", title: "Note from Piyu", body: "This page is yours. Add notes, pin the important ones, and they will be here next time.", date: "Opening day", pinned: false, color: "blush" }
  ],

  shritinet: [
    {
      id: "w1", url: "shriti://home", title: "Shriti Search", host: "search",
      summary: "The only search engine with an opinion about you.",
      content: "Type anything. The result is mostly confidence.\n\nThis engine returns exactly one answer, and that answer is usually \"yes, but have a snack first\". It has never been wrong, because it has never been tested.",
      links: ["shriti://wiki", "shriti://news", "shriti://reviews"]
    },
    {
      id: "w2", url: "shriti://wiki", title: "ShritiWiki", host: "wiki",
      summary: "The free encyclopedia that exactly one person trusts.",
      content: "Shriti (noun)\n\nA person capable of simultaneous dramatic sighing and impeccable taste in music. Known for keeping a mental list of every restaurant worth returning to, and every one that has been quietly struck off.\n\nUsage: \"That is very Shriti\" — referring to a decision that is dramatic, correct, and slightly late.",
      links: ["shriti://home", "shriti://daily"]
    },
    {
      id: "w3", url: "shriti://news", title: "Shriti News", host: "news",
      summary: "Breaking: local woman claims \"five more minutes\". Scientists baffled.",
      content: "The countdown, first reported several years ago, is now believed to run on a clock no instrument can measure.\n\nA spokesperson said the situation was \"completely fine\" before returning to bed with a phone.\n\nWeather: bright, with a strong chance of ignoring it.",
      links: ["shriti://wiki", "shriti://daily"]
    },
    {
      id: "w4", url: "shriti://reviews", title: "Shriti Reviews", host: "reviews",
      summary: "Honest ratings of questionable life choices.",
      content: "Iced coffee at 9pm: ★★★★★\nDid I sleep? No. Was it worth it? Absolutely.\n\nReorganising the room instead of finishing the task: ★★★★☆\nEfficient use of time, if time is not the thing being measured.\n\nThird alarm: ★★☆☆☆\nConfident, but naive.",
      links: ["shriti://home", "shriti://news"]
    },
    {
      id: "w5", url: "shriti://daily", title: "Shriti Daily", host: "daily",
      summary: "A daily dose of curated nonsense.",
      content: "Today's horoscope\n\nYou will open fourteen tabs and remember why you opened three of them. One tab will be a recipe you will never cook. This is tradition, and tradition matters.\n\nLucky object: the mug you like best. Lucky activity: doing nothing, deliberately, for eleven minutes.",
      links: ["shriti://reviews", "shriti://wiki"]
    },
    {
      id: "w6", url: "shriti://weather", title: "Shriti Weather", host: "weather",
      summary: "A forecast with no data and total confidence.",
      content: "Today\n\nBright, then softer. Small chance of procrastination in the afternoon, rising to certain by evening.\n\nWind: gentle. Mood: uppish. Visibility: enough to see what needs doing, which you may choose to ignore.",
      links: ["shriti://daily", "shriti://home"]
    }
  ],

  appStoreExtra: [
    { id: "letters", name: "Letters", icon: "letters", tag: "Life", desc: "Three sealed notes from Piyu. Opened in order, or not at all.", rating: "5.0" },
    { id: "moodjar", name: "Mood Jar", icon: "moodjar", tag: "Wellbeing", desc: "A glass jar of small useful prompts. Shake, draw, do the thing.", rating: "4.9" },
    { id: "sketchpad", name: "Sketchpad", icon: "sketchpad", tag: "Create", desc: "A paper-smooth canvas for drawing absolutely nothing important.", rating: "4.8" },
    { id: "mystery", name: "Mystery Box", icon: "mystery", tag: "Classified", desc: "One box. One surprise. Absolutely no refunds.", rating: "5.0" }
  ],

  recycleBin: [
    { id: "rb1", name: "Boring_Resume_Draft.txt", reason: "Too formal. This is not a job interview.", content: "Deleted for being beige. Restored for being funny." },
    { id: "rb2", name: "Alarm_6AM.txt", reason: "Nobody voted for this one.", content: "6:00 AM alarm — permanently banished by popular demand." },
    { id: "rb3", name: "Secret_Compliment.txt", reason: "Piyu deleted this by accident.", content: "You are the reason this project got finished. Do not tell anyone Piyu said that." }
  ],

  wallpapers: [
    { id: "wp-silk", name: "Silk Hour", type: "image", value: "assets/wallpapers/silk-hour.jpg", tone: "light", builtin: true },
    { id: "wp-petal", name: "Petal Sky", type: "image", value: "assets/wallpapers/petal.svg", tone: "light", builtin: true },
    { id: "wp-porcelain", name: "Porcelain", type: "image", value: "assets/wallpapers/porcelain.svg", tone: "light", builtin: true },
    { id: "wp-ribbon", name: "Ribbon", type: "image", value: "assets/wallpapers/ribbon.svg", tone: "light", builtin: true },
    { id: "wp-ridges", name: "Misty Ridges", type: "image", value: "assets/wallpapers/misty-ridges.jpg", tone: "light", builtin: true },
    { id: "wp-garden", name: "Night Garden", type: "image", value: "assets/wallpapers/night-garden.svg", tone: "dark", builtin: true },
    { id: "wp-obsidian", name: "Obsidian", type: "image", value: "assets/wallpapers/obsidian.svg", tone: "dark", builtin: true }
  ],

  notifications: [
    { id: "nt1", app: "Shriti", title: "ShritiOS 3.0 is awake", body: "Six new wallpapers, a proper Studio, and the letters are open.", time: "Now" }
  ],

  site: {
    defaultWallpaper: "wp-silk",
    defaultLockWallpaper: "wp-garden",
    defaultTheme: "light",
    defaultAccent: "rose"
  },

  easterEggs: {
    logoClicks: "Secret unlocked: Piyu says you were always the intended user.",
    searchSecret: "Keyword found: 'shriti' — certified main character.",
    restoreSecret: "Secret_Compliment restored. Piyu is pretending he did not write it.",
    jarSecret: "You drew the rarest prompt. Go outside. Look at one tree."
  }
};

window.ShritiStore = (() => {
  const PREFS_KEY = "shritios_prefs_v3";
  const DRAFT_KEY = "shritios_draft_v3";
  let content = null;
  let undoStack = [];
  let redoStack = [];
  let dirty = false;
  let draftTimer = null;
  const listeners = new Set();

  const defaultPrefs = {
    theme: "light",
    accent: "rose",
    wallpaper: "wp-silk",
    lockWallpaper: "wp-garden",
    wpScale: 100, wpBlur: 0, wpDim: 0, wpPosX: 50, wpPosY: 50,
    lockScale: 100, lockBlur: 0, lockDim: 0, lockPosX: 50, lockPosY: 50,
    brightness: 100,
    volume: 0.65,
    clock24: false,
    sounds: true,
    reducedMotion: false,
    showWidgets: true,
    dockSize: 52,
    dockMagnify: true,
    installedExtras: ["letters"],
    seenIntro: false
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function readEmbedded() {
    const el = document.getElementById("shritios-data");
    if (el && el.textContent.trim()) {
      try {
        const parsed = JSON.parse(el.textContent);
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length) return parsed;
      } catch (err) {
        console.warn("ShritiOS: embedded content is not valid JSON.", err);
      }
    }
    return null;
  }

  function mergeDefaults(base, given) {
    const out = clone(base);
    for (const key of Object.keys(given || {})) {
      const val = given[key];
      if (val === null || val === undefined) continue;
      if (Array.isArray(val)) out[key] = val;
      else if (typeof val === "object") out[key] = Object.assign({}, out[key], val);
      else out[key] = val;
    }
    return out;
  }

  function load() {
    const embedded = readEmbedded();
    content = mergeDefaults(window.DEFAULT_SHRITIOS_CONTENT, embedded || {});
    // Validate the essentials so a bad save cannot break the shell.
    if (!content.meta || typeof content.meta !== "object") content.meta = clone(window.DEFAULT_SHRITIOS_CONTENT.meta);
    if (!Array.isArray(content.wallpapers) || !content.wallpapers.length) content.wallpapers = clone(window.DEFAULT_SHRITIOS_CONTENT.wallpapers);
    ["photos", "videos", "music", "messages", "files", "notes", "letters", "shritinet", "recycleBin", "appStoreExtra", "notifications", "bootMessages", "quickReplies"].forEach((k) => {
      if (!Array.isArray(content[k])) content[k] = clone(window.DEFAULT_SHRITIOS_CONTENT[k] || []);
    });
    if (!content.easterEggs) content.easterEggs = clone(window.DEFAULT_SHRITIOS_CONTENT.easterEggs);
    if (!content.site) content.site = clone(window.DEFAULT_SHRITIOS_CONTENT.site);
  }

  function getPrefs() {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {}; } catch { stored = {}; }
    const site = (content && content.site) || {};
    const seeded = {
      wallpaper: site.defaultWallpaper || defaultPrefs.wallpaper,
      lockWallpaper: site.defaultLockWallpaper || defaultPrefs.lockWallpaper,
      theme: site.defaultTheme || defaultPrefs.theme,
      accent: site.defaultAccent || defaultPrefs.accent
    };
    const merged = { ...defaultPrefs, ...seeded, ...stored };
    if (!Array.isArray(merged.installedExtras)) merged.installedExtras = [...defaultPrefs.installedExtras];
    return merged;
  }

  function savePrefs(prefs) {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }

  function emit() {
    listeners.forEach((fn) => { try { fn(content); } catch (e) { console.error(e); } });
  }

  function queueDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ at: Date.now(), content }));
      } catch {}
    }, 500);
  }

  load();

  return {
    getContent: () => content,
    getPrefs,
    savePrefs,
    defaultPrefs,
    setPrefs(patch) {
      const prefs = { ...getPrefs(), ...patch };
      savePrefs(prefs);
      emit();
      return prefs;
    },
    mutate(fn, { silent = false } = {}) {
      undoStack.push(JSON.stringify(content));
      if (undoStack.length > 40) undoStack.shift();
      redoStack = [];
      fn(content);
      dirty = true;
      queueDraft();
      if (!silent) emit();
    },
    undo() {
      if (!undoStack.length) return false;
      redoStack.push(JSON.stringify(content));
      content = JSON.parse(undoStack.pop());
      dirty = true;
      queueDraft();
      emit();
      return true;
    },
    redo() {
      if (!redoStack.length) return false;
      undoStack.push(JSON.stringify(content));
      content = JSON.parse(redoStack.pop());
      dirty = true;
      queueDraft();
      emit();
      return true;
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    isDirty: () => dirty,
    markClean() {
      dirty = false;
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
    },
    readDraft() {
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && parsed.content ? parsed : null;
      } catch { return null; }
    },
    setContentFromDefaults() {
      undoStack.push(JSON.stringify(content));
      redoStack = [];
      content = clone(window.DEFAULT_SHRITIOS_CONTENT);
      dirty = true;
      queueDraft();
      emit();
    },
    applyDraft() {
      const draft = this.readDraft();
      if (!draft) return false;
      undoStack.push(JSON.stringify(content));
      content = mergeDefaults(window.DEFAULT_SHRITIOS_CONTENT, draft.content);
      dirty = true;
      emit();
      return true;
    },
    discardDraft() {
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    emit
  };
})();
