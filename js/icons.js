/* ShritiOS — original SVG icon library
   Every app icon is drawn by hand: gradient squircle, glass highlight, duotone glyph. */
window.ShritiIcons = (() => {
  const cache = new Map();

  function shell(id, from, to, inner, deep) {
    const dk = deep || "#2a1424";
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="g_${id}" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
        </linearGradient>
        <linearGradient id="s_${id}" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.3"/>
          <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.04"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="l_${id}" cx="0.24" cy="0.12" r="0.72">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.38"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
        <filter id="f_${id}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.1" stdDeviation="1.2" flood-color="${dk}" flood-opacity="0.28"/>
        </filter>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15.5" fill="url(#g_${id})"/>
      <rect x="2" y="2" width="60" height="60" rx="15.5" fill="url(#s_${id})"/>
      <rect x="2" y="2" width="60" height="60" rx="15.5" fill="url(#l_${id})"/>
      <g filter="url(#f_${id})">${inner}</g>
      <rect x="2.5" y="2.5" width="59" height="59" rx="15" fill="none" stroke="#ffffff" stroke-opacity="0.26" stroke-width="1"/>
      <rect x="3" y="3" width="58" height="58" rx="14.5" fill="none" stroke="#000000" stroke-opacity="0.05"/>
    </svg>`;
  }

  const W = 'fill="#ffffff"';

  const ICONS = {
    about: shell("about", "#f3b7cd", "#a06cb8", `
      <circle cx="32" cy="23.5" r="8.5" ${W} fill-opacity="0.94"/>
      <path d="M17.5 47.2c0-7.4 6.5-12.4 14.5-12.4s14.5 5 14.5 12.4" ${W} fill-opacity="0.9"/>
      <path d="M45.6 14.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" ${W} fill-opacity="0.85"/>
    `, "#4a1f3a"),

    photos: shell("photos", "#f8d9a0", "#e0809f", `
      <rect x="13" y="19" width="34" height="27" rx="5.5" ${W} fill-opacity="0.28" stroke="#ffffff" stroke-opacity="0.5" transform="rotate(-4 30 32)"/>
      <rect x="16.5" y="22" width="32" height="25" rx="5" ${W} fill-opacity="0.95"/>
      <circle cx="25.5" cy="30" r="3.2" fill="#e0809f"/>
      <path d="M19 43.5l8.5-8.5 5.2 5 3.9-3.2 7.4 6.7H19z" fill="#e0809f" fill-opacity="0.72"/>
    `),

    videos: shell("videos", "#c6b3ef", "#6b5bc7", `
      <rect x="12.5" y="18" width="39" height="28" rx="7" ${W} fill-opacity="0.2" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.6"/>
      <path d="M27 24.6c0-.8.9-1.3 1.6-.9l9.6 6.2c.7.4.7 1.4 0 1.8l-9.6 6.2c-.7.4-1.6-.1-1.6-.9V24.6z" ${W} fill-opacity="0.96"/>
      <g ${W} fill-opacity="0.55">
        <rect x="12.5" y="22" width="3" height="3" rx="1"/><rect x="12.5" y="30.5" width="3" height="3" rx="1"/><rect x="12.5" y="39" width="3" height="3" rx="1"/>
        <rect x="48.5" y="22" width="3" height="3" rx="1"/><rect x="48.5" y="30.5" width="3" height="3" rx="1"/><rect x="48.5" y="39" width="3" height="3" rx="1"/>
      </g>
    `),

    music: shell("music", "#f6b3d2", "#9a5bc4", `
      <circle cx="32" cy="32" r="16.5" fill="#1d1020" fill-opacity="0.55"/>
      <circle cx="32" cy="32" r="16.5" fill="none" stroke="#ffffff" stroke-opacity="0.35"/>
      <circle cx="32" cy="32" r="11" fill="none" stroke="#ffffff" stroke-opacity="0.16"/>
      <circle cx="32" cy="32" r="6.4" fill="#fbe3ee"/>
      <circle cx="32" cy="32" r="1.7" fill="#9a5bc4"/>
      <path d="M46 15.5l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" ${W} fill-opacity="0.8"/>
    `, "#2b1024"),

    messages: shell("messages", "#a9ddc7", "#4d9c84", `
      <path d="M14.5 24.5c0-3.3 2.7-6 6-6h19c3.3 0 6 2.7 6 6v12c0 3.3-2.7 6-6 6H26l-7.4 5.4c-.8.6-2 0-2-1V40.6c-1.3-1-2-2.6-2-4.2V24.5z" ${W} fill-opacity="0.95"/>
      <circle cx="25" cy="30.5" r="2" fill="#4d9c84"/><circle cx="32" cy="30.5" r="2" fill="#4d9c84"/><circle cx="39" cy="30.5" r="2" fill="#4d9c84"/>
      <path d="M40 42.5h4.5l5 4c.7.6 1.8.1 1.8-.9v-2.4c1.1-.8 1.7-2 1.7-3.4v-8" ${W} fill-opacity="0.35" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.4" stroke-linecap="round" fill="none"/>
    `),

    files: shell("files", "#b8d3f2", "#5d8cc4", `
      <path d="M14 24.5c0-2.8 2.2-5 5-5h8.4l3.6 3.8H45c2.8 0 5 2.2 5 5v15.2c0 2.8-2.2 5-5 5H19c-2.8 0-5-2.2-5-5V24.5z" ${W} fill-opacity="0.95"/>
      <path d="M18.5 30.5h27" stroke="#5d8cc4" stroke-opacity="0.35" stroke-width="1.4"/>
      <rect x="22" y="34.5" width="12" height="2.6" rx="1.3" fill="#5d8cc4" fill-opacity="0.35"/>
      <rect x="22" y="39.5" width="7" height="2.2" rx="1.1" fill="#5d8cc4" fill-opacity="0.25"/>
    `),

    arcade: shell("arcade", "#f4a9b9", "#c12f5b", `
      <rect x="12" y="22" width="40" height="22" rx="11" ${W} fill-opacity="0.94"/>
      <path d="M22 28.5v8M18 32.5h8" stroke="#c12f5b" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="39" cy="30" r="2.3" fill="#c12f5b"/><circle cx="44" cy="34.5" r="2.3" fill="#e0637f"/>
      <rect x="26" y="38.5" width="12" height="2" rx="1" fill="#c12f5b" fill-opacity="0.25"/>
    `),

    notes: shell("notes", "#fbe6a2", "#e0a33f", `
      <path d="M17.5 15h29c1.7 0 3 1.3 3 3v24l-7 7h-25c-1.7 0-3-1.3-3-3V18c0-1.7 1.3-3 3-3z" ${W} fill-opacity="0.96"/>
      <path d="M42.5 49V38.5c0-1.1.9-2 2-2H49z" fill="#f7dca6"/>
      <g stroke="#d89a37" stroke-width="2.1" stroke-linecap="round">
        <line x1="23" y1="24" x2="41" y2="24" stroke-opacity="0.65"/>
        <line x1="23" y1="30" x2="41" y2="30" stroke-opacity="0.45"/>
        <line x1="23" y1="36" x2="35" y2="36" stroke-opacity="0.45"/>
      </g>
      <circle cx="45" cy="19" r="4.2" fill="#e0788f"/>
    `),

    shritinet: shell("shritinet", "#a9dcea", "#3d7fa6", `
      <circle cx="32" cy="32" r="16" fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="2.2"/>
      <ellipse cx="32" cy="32" rx="7" ry="16" fill="none" stroke="#ffffff" stroke-opacity="0.72" stroke-width="1.6"/>
      <path d="M16.5 27.5h31M16.5 36.5h31" stroke="#ffffff" stroke-opacity="0.72" stroke-width="1.6"/>
      <path d="M43.5 13.5l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" ${W} fill-opacity="0.9"/>
      <circle cx="19" cy="46" r="2.4" fill="#ffffff" fill-opacity="0.55"/>
    `),

    appstore: shell("appstore", "#ddd2f6", "#7a5cba", `
      <path d="M18 24.5h28l-2.4 20.2c-.2 1.6-1.6 2.8-3.2 2.8H23.6c-1.6 0-3-1.2-3.2-2.8L18 24.5z" ${W} fill-opacity="0.94"/>
      <path d="M25 27v-3.5a7 7 0 0 1 14 0V27" fill="none" stroke="#ffffff" stroke-opacity="0.95" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M32 33.5l1.2 2.9 2.9 1.2-2.9 1.2-1.2 2.9-1.2-2.9-2.9-1.2 2.9-1.2z" fill="#7a5cba"/>
    `),

    settings: shell("settings", "#e3dbe6", "#7c7386", `
      <circle cx="32" cy="32" r="7.2" fill="none" stroke="#ffffff" stroke-width="3.4"/>
      <g stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-opacity="0.92">
        <path d="M32 14.5v5"/><path d="M32 44.5v5"/><path d="M14.5 32h5"/><path d="M44.5 32h5"/>
        <path d="M19.6 19.6l3.5 3.5"/><path d="M40.9 40.9l3.5 3.5"/><path d="M44.4 19.6l-3.5 3.5"/><path d="M23.1 40.9l-3.5 3.5"/>
      </g>
    `),

    recycle: shell("recycle", "#e8c4cb", "#a4777f", `
      <path d="M22.5 25.5h19l-1.7 19.2c-.2 1.6-1.5 2.8-3.1 2.8H27.3c-1.6 0-2.9-1.2-3.1-2.8L22.5 25.5z" ${W} fill-opacity="0.94"/>
      <path d="M20.5 25.5h23" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-opacity="0.95"/>
      <path d="M27 25.5v-4.2c0-1.1.9-2 2-2h6c1.1 0 2 .9 2 2v4.2" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <g stroke="#a4777f" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.45"><path d="M28.5 31v11"/><path d="M35.5 31v11"/></g>
    `),

    letters: shell("letters", "#f6d6c4", "#c78a86", `
      <rect x="14" y="21" width="36" height="25" rx="4.5" ${W} fill-opacity="0.94"/>
      <path d="M15.5 23.5L32 34.5l16.5-11" fill="none" stroke="#c78a86" stroke-opacity="0.6" stroke-width="1.9" stroke-linejoin="round"/>
      <circle cx="45" cy="42" r="5.4" fill="#a94a68"/>
      <path d="M45 39.6l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#ffdbe6"/>
    `),

    moodjar: shell("moodjar", "#fbe0a6", "#dd7f9f", `
      <path d="M22 27h20v18c0 3.3-2.7 6-6 6H28c-3.3 0-6-2.7-6-6V27z" ${W} fill-opacity="0.42" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.8"/>
      <rect x="20.5" y="20" width="23" height="6.5" rx="2.6" ${W} fill-opacity="0.95"/>
      <path d="M32 32l1.5 3.6 3.6 1.5-3.6 1.5L32 42.2l-1.5-3.6-3.6-1.5 3.6-1.5z" ${W} fill-opacity="0.95"/>
      <path d="M18 51h28" stroke="#ffffff" stroke-opacity="0.4" stroke-width="1.6" stroke-linecap="round"/>
    `),

    sketchpad: shell("sketchpad", "#bde0ee", "#8b7bc4", `
      <path d="M19.5 44.5l3.2-9.4 14-14a3.4 3.4 0 0 1 4.8 0l2.4 2.4a3.4 3.4 0 0 1 0 4.8l-14 14-9.4 3.2z" ${W} fill-opacity="0.95"/>
      <path d="M35 23.5l7.5 7.5" stroke="#8b7bc4" stroke-opacity="0.4" stroke-width="1.8"/>
      <path d="M22.7 35.1l4.2 4.2" stroke="#8b7bc4" stroke-opacity="0.3" stroke-width="1.6"/>
      <path d="M44 15.5l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" ${W} fill-opacity="0.8"/>
    `),

    mystery: shell("mystery", "#f4bcca", "#a8456b", `
      <rect x="16" y="24" width="32" height="23" rx="4" ${W} fill-opacity="0.94"/>
      <rect x="13.5" y="17.5" width="37" height="8" rx="3.2" ${W} fill-opacity="0.98"/>
      <path d="M32 17.5V47" stroke="#a8456b" stroke-opacity="0.45" stroke-width="3.2"/>
      <path d="M32 17.5c-4.5 0-8-2-8-5s5-3 8 5zm0 0c4.5 0 8-2 8-5s-5-3-8 5z" fill="#ffffff" fill-opacity="0.9" stroke="#a8456b" stroke-opacity="0.3" stroke-width="0.8"/>
    `)
  };

  let uid = 0;
  /* Every copy gets unique gradient ids: several copies of one icon live on
     the page at once, and duplicate ids (or ids inside a hidden shell) can
     stop a browser resolving the paint. */
  function get(id) {
    const svg = ICONS[id] || ICONS.files;
    const key = (ICONS[id] ? id : "files") + "_" + (++uid);
    return svg
      .replace(/id="(g|s|l|f)_([a-z]+)"/g, 'id="$1_$2_' + key + '"')
      .replace(/url\(#(g|s|l|f)_([a-z]+)\)/g, "url(#$1_$2_" + key + ")");
  }

  /* Small monochrome glyphs for UI details */
  const GLYPHS = {
    file: '<path d="M5 2.5h5L13 5.5v8H5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.6 2.6v3.2h3.2" fill="none" stroke="currentColor" stroke-width="1.2"/>',
    folder: '<path d="M2.5 5.2c0-.9.7-1.6 1.6-1.6H7l1.4 1.5h4.5c.9 0 1.6.7 1.6 1.6v5.6c0 .9-.7 1.6-1.6 1.6H4.1c-.9 0-1.6-.7-1.6-1.6z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    doc: '<path d="M4.5 2h4.2L12 5.4V14H4.5z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.6 7h3.4M6.6 9.4h3.4M6.6 11.8h2" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>',
    play: '<path d="M5 3.2l7 4.8-7 4.8z" fill="currentColor"/>',
    pause: '<rect x="4.5" y="3" width="2.6" height="10" rx="1" fill="currentColor"/><rect x="8.9" y="3" width="2.6" height="10" rx="1" fill="currentColor"/>',
    prev: '<path d="M12 3.6L6 8l6 4.4z" fill="currentColor"/><rect x="3.4" y="3.6" width="1.6" height="8.8" rx=".8" fill="currentColor"/>',
    next: '<path d="M4 3.6L10 8l-6 4.4z" fill="currentColor"/><rect x="11" y="3.6" width="1.6" height="8.8" rx=".8" fill="currentColor"/>',
    shuffle: '<path d="M2.5 4.5h2.8c1 0 1.9.5 2.5 1.3l3 4.2c.6.8 1.5 1.3 2.5 1.3h2.2M2.5 11.6h2.8c1 0 1.9-.5 2.5-1.3l.6-.8M9 6.4l.6-.8c.6-.8 1.5-1.3 2.5-1.3h2.9M12.7 2.5l2 2-2 2M12.7 9.6l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    repeat: '<path d="M4 7.5V6a2 2 0 0 1 2-2h6M10.6 2.6L12.8 4 10.6 5.4M12 8.5V10a2 2 0 0 1-2 2H4M5.4 13.4L3.2 12l2.2-1.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    volume: '<path d="M3.5 6.2h2.2L9 3.6v8.8L5.7 9.8H3.5z" fill="currentColor"/><path d="M11.4 5.8a3.4 3.4 0 0 1 0 4.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    plus: '<path d="M8 3.5v9M3.5 8h9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    trash: '<path d="M3.5 5h9M6.4 5V3.4h3.2V5M4.8 5l.6 8h5.2l.6-8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<path d="M10.6 2.6l2.8 2.8-2 1 .3 2.6-3.4 3.4-.8-3-3.2-3.2 3-3.2 2.6.3z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.9 9.1L2.6 13.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
    check: '<path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    home: '<path d="M2.8 7.4L8 3l5.2 4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M4.4 6.8v6.4h7.2V6.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    refresh: '<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v3.2H9.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
    send: '<path d="M2.6 8L13.4 2.8 10 13.2 7.6 9z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    close: '<path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    download: '<path d="M8 2.5v7M4.8 6.6L8 9.8l3.2-3.2M3.4 12.4h9.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
    upload: '<path d="M8 9.5v-7M4.8 5.4L8 2.2l3.2 3.2M3.4 12.4h9.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
    sparkle: '<path d="M8 1.8l1.4 3.8L13.2 7l-3.8 1.4L8 12.2 6.6 8.4 2.8 7l3.8-1.4z" fill="currentColor"/>',
    heart: '<path d="M8 13.2S2.6 9.8 2.6 6.3A2.8 2.8 0 0 1 8 4.7a2.8 2.8 0 0 1 5.4 1.6c0 3.5-5.4 6.9-5.4 6.9z" fill="currentColor"/>',
    image: '<rect x="2.6" y="3.4" width="10.8" height="9.2" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="6" cy="6.8" r="1.2" fill="currentColor"/><path d="M3.4 11.6l3.2-3.2 2.2 2.2 2-1.6 2.8 2.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
    gear: '<circle cx="8" cy="8" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 2.2v1.6M8 12.2v1.6M2.2 8h1.6M12.2 8h1.6M3.9 3.9l1.1 1.1M11 11l1.1 1.1M12.1 3.9L11 5M5 11l-1.1 1.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    lock: '<rect x="3.6" y="7" width="8.8" height="6.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.8 7V5.2a2.2 2.2 0 0 1 4.4 0V7" fill="none" stroke="currentColor" stroke-width="1.3"/>',
    star: '<path d="M8 2l1.8 4.1L14 7.2l-3.2 2.6.9 4.2L8 11.7 4.3 14l.9-4.2L2 7.2l4.2-1.1z" fill="currentColor"/>'
  };

  function glyph(name, size = 16) {
    const body = GLYPHS[name] || GLYPHS.sparkle;
    return `<svg viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  return { get, glyph, all: ICONS };
})();
