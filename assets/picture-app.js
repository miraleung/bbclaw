(() => {
  const B = BabyApps,
    V = BabyVocabulary,
    E = B.el,
    isEmoji = document.body.dataset.pictureMode === "emoji";
  const lang = B.languageSelect(),
    category = E("select", { "aria-label": "Category" });
  category.append(E("option", { value: "All", text: "All discoveries" }));
  V.categories.forEach((c) =>
    category.append(E("option", { value: c, text: c })),
  );
  const { main } = B.shell({
    title: isEmoji ? "Emoji Safari" : "Picture Words",
    icon: isEmoji ? "🦁" : "🎨",
    subtitle: isEmoji
      ? "One little letter. A whole world of friends."
      : "Type a word and see what appears.",
    help: isEmoji
      ? "Tap a letter or type one to meet words beginning with that letter. Tap any picture to see and hear its name. Change language for English, French, or Chinese; Chinese letters use pinyin. Categories help you explore. Repeatedly tap a letter to cycle through its friends."
      : "Type an English, French, or Chinese word, or pinyin, and tap Find. A phrase can become a row of pictures. Tap a picture to hear its name. Unknown words are marked with a question mark rather than an invented picture. Browse categories to discover more. No hidden shortcuts.",
  });
  const input = E("input", {
    type: "search",
    placeholder: isEmoji
      ? "Type a letter or word…"
      : "Try butterfly, papillon, 蝴蝶…",
    "aria-label": isEmoji ? "Letter or word" : "Word to turn into a picture",
    autocapitalize: "off",
    autocomplete: "off",
  });
  const art = E("span", { class: "big-emoji", text: "🦁", role: "button", tabindex: "0", "aria-label": "Hear word" }),
    word = E("p", { class: "word-display", text: "lion" }),
    pinyin = E("p", { class: "pinyin" }),
    langPills = E("div", { class: "lang-pills", role: "group", "aria-label": "Speak one voice" }),
    other = E("a", {
      class: "muted hero-trace-link",
      style: "text-align:center",
      title: "Trace the Chinese word",
    });
  const pillDefs = [
    ["en", "EN", "en-CA"],
    ["fr", "FR", "fr-CA"],
    ["zh", "普通话", "zh-CN"],
    ["yue", "粤语", "zh-HK"],
  ];
  const pillMap = {};
  for (const [code, label, locale] of pillDefs) {
    const btn = E("button", {
      type: "button",
      class: "lang-pill",
      "data-lang-code": code,
      ...(code === "zh" || code === "yue" ? { "data-own-reading": "" } : {}),
      text: label,
      onclick: () => {
        if (!selected) return;
        const spokenText = code === "yue" ? selected.yue || selected.zh : selected[code];
        if (!spokenText) return;
        B.stop();
        B.speak(spokenText, locale);
      },
    });
    pillMap[code] = btn;
    langPills.append(btn);
  }
  const activeLangCode = (tag) => {
    const t = String(tag || "").replaceAll("_", "-").toLowerCase();
    if (!t) return "";
    if (/^(?:yue|zh-(?:yue|(?:hant-)?(?:hk|mo)))(?:-|$)/.test(t)) return "yue";
    if (/^(?:zh|cmn)(?:-|$)/.test(t)) return "zh";
    if (t.startsWith("fr")) return "fr";
    if (t.startsWith("en")) return "en";
    return "";
  };
  document.addEventListener("babyspeechactive", (event) => {
    const code = activeLangCode(event.detail?.lang);
    for (const [k, btn] of Object.entries(pillMap)) {
      btn.classList.toggle("speaking", k === code);
      btn.setAttribute("aria-current", k === code ? "true" : "false");
    }
  });
  const hero = E(
    "section",
    { class: "panel picture-hero", "aria-label": "Selected picture" },
    [art, word, pinyin, langPills, other],
  );
  const result = E("div", { class: "controls center" }),
    grid = E("div", { class: "tile-grid" }),
    status = E("p", { id: "status", class: "status", role: "status" });
  const favorites = new Set(B.load("favoriteWords", []));
  let favoritesOnly = false,
    visibleList = [],
    pageIndex = 0;
  const pageSize = 6;
  const pager = E("nav", {
    class: "picture-pager",
    "aria-label": "Picture pages",
  });
  const favorite = E("button", {
    "aria-label": "Save favorite word",
    onclick: () => {
      if (favorites.has(selected.en)) favorites.delete(selected.en);
      else favorites.add(selected.en);
      B.save("favoriteWords", [...favorites]);
      updateFavorite();
      if (favoritesOnly) render();
    },
  });
  function updateFavorite() {
    favorite.textContent = favorites.has(selected.en)
      ? "★ Saved"
      : "☆ Save word";
    favorite.setAttribute("aria-pressed", String(favorites.has(selected.en)));
  }
  let selected = V.lookup("lion")[0],
    lastLetter = "",
    cycle = 0;
  function say(w) {
    B.stop();
    return B.speakMultilingual(w, lang.value);
  }
  // Crisp inline SVG art for Unicode 12-15 emojis that older tablets/Safari miss (keyed by emoji)
  const svgIcon = (body) =>
    `<svg class="icon-art" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">${body}</svg>`;
  const customArt = {
    "🪥": svgIcon('<rect x="10" y="34" width="44" height="9" rx="4.5" transform="rotate(-32 32 38)" fill="#3b97c4"/><rect x="37" y="13" width="16" height="11" rx="3" transform="rotate(-32 45 18)" fill="#ffffff" stroke="#85bfd6" stroke-width="2"/><path d="M40 16l4 7M44 13l4 7M48 11l4 7" stroke="#5cc4e8" stroke-width="2" stroke-linecap="round"/><circle cx="48" cy="11" r="4" fill="#a8e6ff" opacity=".85"/>'),
    "🧈": svgIcon('<ellipse cx="32" cy="46" rx="26" ry="9" fill="#e2ecf2" stroke="#9eb5c2" stroke-width="2"/><rect x="14" y="24" width="28" height="18" rx="3" fill="#ffe066" stroke="#d9a726" stroke-width="2"/><polygon points="14,24 22,17 50,17 42,24" fill="#fff099" stroke="#d9a726" stroke-width="2"/><polygon points="42,24 50,17 50,35 42,42" fill="#f3c63d" stroke="#d9a726" stroke-width="2"/>'),
    "🧼": svgIcon('<rect x="10" y="24" width="44" height="24" rx="12" fill="#f7a8c4" stroke="#d97398" stroke-width="2"/><circle cx="20" cy="18" r="5" fill="#d9f4ff" stroke="#7cc6e8" stroke-width="1.5"/><circle cx="32" cy="14" r="6" fill="#d9f4ff" stroke="#7cc6e8" stroke-width="1.5"/><circle cx="46" cy="20" r="4" fill="#d9f4ff" stroke="#7cc6e8" stroke-width="1.5"/>'),
    "🪞": svgIcon('<rect x="16" y="8" width="32" height="48" rx="16" fill="#d79b4b" stroke="#9c6a24" stroke-width="2"/><rect x="21" y="13" width="22" height="38" rx="11" fill="#cfefff"/><path d="M25 22l12-6M25 32l14-7" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>'),
    "🛝": svgIcon('<path d="M14 54V18M24 54V18M14 28h10M14 38h10M14 48h10" stroke="#c85a32" stroke-width="4" stroke-linecap="round"/><path d="M24 18c10 0 12 24 28 32" fill="none" stroke="#f59e0b" stroke-width="9" stroke-linecap="round"/><path d="M24 18c10 0 12 24 28 32" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>'),
    "🛞": svgIcon('<circle cx="32" cy="32" r="24" fill="#334155" stroke="#1e293b" stroke-width="3"/><circle cx="32" cy="32" r="13" fill="#cbd5e1"/><circle cx="32" cy="32" r="5" fill="#475569"/><path d="M32 19v26M19 32h26M23 23l18 18M41 23L23 41" stroke="#64748b" stroke-width="2.5"/>'),
    "🧇": svgIcon('<circle cx="32" cy="32" r="24" fill="#f5b942" stroke="#c98416" stroke-width="2.5"/><path d="M16 24h32M14 32h36M16 40h32M24 16v32M32 14v36M40 16v32" stroke="#c98416" stroke-width="2.5"/><rect x="26" y="25" width="12" height="10" rx="2" fill="#fff3b0"/>'),
    "🧄": svgIcon('<path d="M32 10c2 6 16 10 18 24 1 11-7 18-18 18s-19-7-18-18c2-14 16-18 18-24z" fill="#f5efe6" stroke="#cbbba8" stroke-width="2"/><path d="M32 14v38M23 22c-3 10-2 22 2 28M41 22c3 10 2 22-2 28" fill="none" stroke="#d9cab8" stroke-width="2"/>'),
    "🧅": svgIcon('<path d="M32 10c4 7 18 12 18 26 0 11-8 17-18 17s-18-6-18-17c0-14 14-19 18-26z" fill="#d9915b" stroke="#9e5a28" stroke-width="2"/><path d="M32 14v39M22 22c-3 10-2 20 3 28M42 22c3 10 2 20-3 28" fill="none" stroke="#b9703c" stroke-width="2"/>'),
    "🪀": svgIcon('<circle cx="32" cy="34" r="20" fill="#ef4444" stroke="#b91c1c" stroke-width="2.5"/><circle cx="32" cy="34" r="10" fill="#fde047"/><path d="M32 14C34 6 44 6 48 12" fill="none" stroke="#475569" stroke-width="3" stroke-linecap="round"/>'),
    "🪁": svgIcon('<polygon points="32,8 50,26 32,44 14,26" fill="#0ea5e9" stroke="#0369a1" stroke-width="2"/><polygon points="32,8 50,26 32,26" fill="#facc15"/><polygon points="14,26 32,26 32,44" fill="#f43f5e"/><path d="M32 44c2 6-5 10 2 15" fill="none" stroke="#64748b" stroke-width="2.5" stroke-linecap="round"/>'),
    "🪴": svgIcon('<polygon points="20,38 44,38 40,56 24,56" fill="#c86d42" stroke="#9a4b26" stroke-width="2"/><rect x="17" y="34" width="30" height="6" rx="2" fill="#dc7f52"/><path d="M32 34c-2-12-14-16-16-10 4 4 10 6 16 10zm0 0c2-14 14-18 16-11-4 5-10 7-16 11zm0 0c0-14-5-22 0-26 5 4 0 12 0 26z" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/>'),
    "🪨": svgIcon('<path d="M12 46l6-22 16-10 16 8 4 24-10 6H20z" fill="#94a3b8" stroke="#475569" stroke-width="2.5"/><path d="M18 24l14 6 18-8M32 30l-4 22" stroke="#cbd5e1" stroke-width="2" fill="none"/>'),
    "🪵": svgIcon('<rect x="10" y="24" width="36" height="22" rx="10" fill="#8b5a2b" stroke="#5c3a19" stroke-width="2"/><ellipse cx="46" cy="35" rx="8" ry="11" fill="#deb887" stroke="#5c3a19" stroke-width="2"/><ellipse cx="46" cy="35" rx="4" ry="6" fill="none" stroke="#a67c52" stroke-width="1.5"/>'),
    "🪶": svgIcon('<path d="M14 52C20 30 34 14 52 10c-2 18-14 34-34 40z" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/><path d="M12 54L46 16" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>'),
    "🫧": svgIcon('<circle cx="24" cy="36" r="14" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.5"/><circle cx="44" cy="24" r="10" fill="#ede9fe" stroke="#a78bfa" stroke-width="2.5"/><circle cx="43" cy="45" r="7" fill="#fce7f3" stroke="#f472b6" stroke-width="2"/><circle cx="19" cy="31" r="3" fill="#fff"/><circle cx="40" cy="20" r="2.2" fill="#fff"/>'),
    "🫀": svgIcon('<path d="M32 54C16 44 12 30 16 20c3-7 11-9 16-4 5-5 13-3 16 4 4 10 0 24-16 34z" fill="#dc2626" stroke="#991b1b" stroke-width="2"/><path d="M26 16V8h6v8M36 17l5-7 5 3-5 7" fill="#ef4444" stroke="#991b1b" stroke-width="1.8"/>'),
    "🫁": svgIcon('<path d="M32 10v20M32 24l-8 8M32 24l8 8" stroke="#64748b" stroke-width="4" stroke-linecap="round"/><path d="M26 20c-10 0-16 14-14 28 1 6 10 6 14 2V20zM38 20c10 0 16 14 14 28-1 6-10 6-14 2V20z" fill="#f472b6" stroke="#db2777" stroke-width="2"/>'),
    "🩷": svgIcon('<path d="M32 54C14 42 8 30 12 20c3-8 13-9 20-1 7-8 17-7 20 1 4 10-2 22-20 34z" fill="#f472b6" stroke="#db2777" stroke-width="2"/>'),
    "🩶": svgIcon('<path d="M32 54C14 42 8 30 12 20c3-8 13-9 20-1 7-8 17-7 20 1 4 10-2 22-20 34z" fill="#94a3b8" stroke="#64748b" stroke-width="2"/>'),
    "🪟": svgIcon('<rect x="10" y="10" width="44" height="44" rx="4" fill="#bae6fd" stroke="#92400e" stroke-width="4"/><path d="M32 10v44M10 32h44" stroke="#92400e" stroke-width="4"/><circle cx="22" cy="20" r="4" fill="#fde047"/>'),
    "🪣": svgIcon('<polygon points="16,22 48,22 43,54 21,54" fill="#38bdf8" stroke="#0284c7" stroke-width="2.5"/><path d="M18 22c0-10 28-10 28 0" fill="none" stroke="#64748b" stroke-width="3"/>'),
    "🪜": svgIcon('<path d="M22 10l-4 44M42 10l4 44M21 19h22M20 29h24M19 39h26M18 49h28" stroke="#b45309" stroke-width="4" stroke-linecap="round"/>'),
    "🫖": svgIcon('<ellipse cx="32" cy="38" rx="18" ry="14" fill="#14b8a6" stroke="#0f766e" stroke-width="2"/><path d="M14 36c-6-2-8-8-4-10M50 32c7 0 8 10 0 12" fill="none" stroke="#0f766e" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="24" rx="10" ry="4" fill="#2dd4bf" stroke="#0f766e" stroke-width="2"/><circle cx="32" cy="18" r="3.5" fill="#0f766e"/>'),
    "🫐": svgIcon('<circle cx="24" cy="38" r="13" fill="#4f46e5" stroke="#312e81" stroke-width="2"/><circle cx="41" cy="35" r="12" fill="#4338ca" stroke="#312e81" stroke-width="2"/><circle cx="32" cy="24" r="11" fill="#6366f1" stroke="#312e81" stroke-width="2"/><circle cx="21" cy="34" r="3" fill="#a5b4fc"/>'),
    "🫛": svgIcon('<path d="M10 40c8-16 30-26 44-16-4 18-24 28-44 16z" fill="#4ade80" stroke="#15803d" stroke-width="2.5"/><circle cx="23" cy="35" r="5" fill="#86efac" stroke="#15803d" stroke-width="1.5"/><circle cx="34" cy="30" r="5" fill="#86efac" stroke="#15803d" stroke-width="1.5"/><circle cx="44" cy="26" r="4.5" fill="#86efac" stroke="#15803d" stroke-width="1.5"/>'),
    "🫒": svgIcon('<ellipse cx="32" cy="34" rx="15" ry="19" fill="#65a30d" stroke="#3f6212" stroke-width="2.5"/><circle cx="32" cy="22" r="5" fill="#ef4444"/><path d="M32 10c6 0 12 4 14 10" fill="none" stroke="#3f6212" stroke-width="3" stroke-linecap="round"/>'),
    "🫑": svgIcon('<path d="M32 18c-12 0-18 8-16 22 1 10 8 14 16 12 8 2 15-2 16-12 2-14-4-22-16-22z" fill="#22c55e" stroke="#15803d" stroke-width="2.5"/><path d="M32 18c0-5 3-8 7-8" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>'),
    "🫘": svgIcon('<ellipse cx="23" cy="34" rx="10" ry="14" transform="rotate(-22 23 34)" fill="#b45309" stroke="#78350f" stroke-width="2"/><ellipse cx="41" cy="32" rx="10" ry="14" transform="rotate(20 41 32)" fill="#d97706" stroke="#78350f" stroke-width="2"/>'),
    "🫚": svgIcon('<path d="M16 42c-4-8 4-16 12-14 2-10 14-14 18-6 6 2 8 12 0 18-4 8-22 10-30 2z" fill="#d4a373" stroke="#8d5524" stroke-width="2.5"/>'),
    "🫔": svgIcon('<polygon points="10,40 28,16 54,28 36,52" fill="#e9d8a6" stroke="#b08968" stroke-width="2"/><rect x="23" y="24" width="18" height="18" rx="4" transform="rotate(-24 32 33)" fill="#f4a261" stroke="#c85a32" stroke-width="2"/>'),
    "🪼": svgIcon('<path d="M14 32c0-14 36-14 36 0z" fill="#f472b6" stroke="#db2777" stroke-width="2"/><path d="M20 32c-2 8 3 14-1 22M28 32c2 9-2 15 1 23M36 32c-2 9 2 15-1 23M44 32c2 8-3 14 1 22" fill="none" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/>'),
    "🦫": svgIcon('<ellipse cx="30" cy="38" rx="16" ry="13" fill="#92400e"/><circle cx="22" cy="24" r="10" fill="#b45309"/><ellipse cx="49" cy="44" rx="9" ry="5" fill="#475569"/><rect x="19" y="29" width="6" height="5" rx="1" fill="#fff"/><circle cx="19" cy="22" r="2" fill="#1e293b"/>'),
    "🦣": svgIcon('<ellipse cx="34" cy="36" rx="18" ry="14" fill="#78350f"/><circle cx="22" cy="28" r="11" fill="#92400e"/><path d="M16 32c-6 8-6 18 2 20" fill="none" stroke="#fef3c7" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="25" r="2" fill="#1e293b"/>'),
    "🦤": svgIcon('<ellipse cx="34" cy="38" rx="16" ry="13" fill="#94a3b8"/><circle cx="22" cy="22" r="9" fill="#64748b"/><path d="M14 22c-6 1-8 6-4 8 4 0 8-2 8-6z" fill="#f59e0b"/><circle cx="20" cy="20" r="2" fill="#1e293b"/>'),
    "🦭": svgIcon('<ellipse cx="32" cy="40" rx="20" ry="13" fill="#94a3b8"/><circle cx="22" cy="26" r="10" fill="#cbd5e1"/><circle cx="19" cy="24" r="2" fill="#1e293b"/><ellipse cx="16" cy="29" rx="3" ry="2" fill="#334155"/>'),
    "🦬": svgIcon('<ellipse cx="34" cy="36" rx="18" ry="13" fill="#5c3a21"/><circle cx="20" cy="30" r="11" fill="#3f2512"/><path d="M14 20c-3-4 0-8 4-7M26 20c3-4 0-8-4-7" fill="none" stroke="#fef3c7" stroke-width="3" stroke-linecap="round"/>'),
    "🫏": svgIcon('<ellipse cx="36" cy="38" rx="15" ry="11" fill="#94a3b8"/><circle cx="22" cy="28" r="9" fill="#94a3b8"/><ellipse cx="18" cy="14" rx="3" ry="8" fill="#64748b"/><ellipse cx="25" cy="14" rx="3" ry="8" fill="#64748b"/><circle cx="19" cy="27" r="2" fill="#1e293b"/>'),
    "🫎": svgIcon('<circle cx="32" cy="38" r="14" fill="#78350f"/><path d="M22 26c-8-4-12-10-10-16 4 4 8 4 10 8M42 26c8-4 12-10 10-16-4 4-8 4-10 8" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/><circle cx="27" cy="36" r="2.2" fill="#1e293b"/><circle cx="37" cy="36" r="2.2" fill="#1e293b"/>'),
    "🪿": svgIcon('<ellipse cx="36" cy="42" rx="15" ry="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/><path d="M24 40c-2-10 0-20 4-24" fill="none" stroke="#f8fafc" stroke-width="7" stroke-linecap="round"/><circle cx="28" cy="16" r="6" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/><polygon points="22,16 14,19 22,21" fill="#f97316"/>'),
    "🪱": svgIcon('<path d="M12 42c6-12 16-12 20 0s14 12 20-4" fill="none" stroke="#f472b6" stroke-width="10" stroke-linecap="round"/><circle cx="51" cy="36" r="2" fill="#1e293b"/>'),
    "🪲": svgIcon('<ellipse cx="32" cy="36" rx="16" ry="18" fill="#16a34a" stroke="#14532d" stroke-width="2"/><circle cx="32" cy="16" r="8" fill="#15803d"/><path d="M32 22v32M16 30l-7-4M48 30l7-4M16 42l-7 4M48 42l7 4" stroke="#14532d" stroke-width="2.5" stroke-linecap="round"/>'),
    "🪰": svgIcon('<ellipse cx="32" cy="36" rx="10" ry="14" fill="#334155"/><ellipse cx="20" cy="28" rx="10" ry="6" transform="rotate(-25 20 28)" fill="#bae6fd" opacity=".8"/><ellipse cx="44" cy="28" rx="10" ry="6" transform="rotate(25 44 28)" fill="#bae6fd" opacity=".8"/><circle cx="29" cy="24" r="3" fill="#ef4444"/><circle cx="35" cy="24" r="3" fill="#ef4444"/>'),
    "🪸": svgIcon('<path d="M32 54V28M32 38l-14-12M32 34l14-14M18 26v-12M46 20v-10M32 28l-6-14M32 28l6-14" fill="none" stroke="#fb7185" stroke-width="6" stroke-linecap="round"/>'),
    "🪺": svgIcon('<ellipse cx="32" cy="40" rx="22" ry="12" fill="#a16207" stroke="#713f12" stroke-width="2.5"/><ellipse cx="26" cy="35" rx="5" ry="7" fill="#7dd3fc"/><ellipse cx="38" cy="35" rx="5" ry="7" fill="#7dd3fc"/>'),
    "🩻": svgIcon('<rect x="12" y="8" width="40" height="48" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/><path d="M32 16v32M22 22h20M20 30h24M22 38h20M25 46h14" stroke="#bae6fd" stroke-width="3.5" stroke-linecap="round"/>'),
    "🪮": svgIcon('<rect x="10" y="20" width="44" height="10" rx="5" fill="#ec4899"/><path d="M16 30v16M22 30v16M28 30v16M34 30v16M40 30v16M46 30v16" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/>'),
    "🪡": svgIcon('<path d="M48 12L14 52" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/><path d="M42 18c8 4 10 18-4 24-10 4-14 12-4 14" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>'),
    "🪢": svgIcon('<path d="M12 36c8-16 24-16 32 0s12 0 8-12c-4-12-20-12-28 4s-12 16-12 8z" fill="none" stroke="#d97706" stroke-width="6" stroke-linecap="round"/>'),
    "🪙": svgIcon('<circle cx="32" cy="32" r="22" fill="#facc15" stroke="#ca8a04" stroke-width="3"/><circle cx="32" cy="32" r="15" fill="none" stroke="#eab308" stroke-width="2"/><path d="M32 21v22M26 27c0-3 12-3 12 0s-12 4-12 8 12 4 12 0" fill="none" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>'),
    "🧊": svgIcon('<rect x="14" y="14" width="36" height="36" rx="8" fill="#bae6fd" stroke="#38bdf8" stroke-width="3"/><path d="M22 22h10M22 28h6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
    "🪑": svgIcon('<path d="M20 12v42M44 32v22M20 32h24M20 18h20" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>'),
    "🫷": svgIcon('<rect x="16" y="18" width="28" height="28" rx="10" fill="#fbbf24" stroke="#d97706" stroke-width="2"/><path d="M12 32H6m6-8H8m4 16H8" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>'),
    "🫣": svgIcon('<circle cx="32" cy="32" r="22" fill="#fde047" stroke="#eab308" stroke-width="2"/><circle cx="24" cy="28" r="3" fill="#1e293b"/><rect x="14" y="32" width="36" height="14" rx="6" fill="#fb923c" stroke="#c2410c" stroke-width="2"/>'),
    "🫴": svgIcon('<path d="M12 36c6 8 24 10 38 2 4-2 4-8-2-8H26c-4 0-8-4-14 6z" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>'),
    "🦦": svgIcon('<ellipse cx="34" cy="40" rx="18" ry="12" fill="#92400e"/><circle cx="22" cy="24" r="10" fill="#b45309"/><circle cx="19" cy="22" r="2" fill="#1e293b"/><ellipse cx="16" cy="26" rx="3" ry="2" fill="#1e293b"/><ellipse cx="34" cy="42" rx="10" ry="6" fill="#deb887"/>'),
    "🦩": svgIcon('<ellipse cx="36" cy="32" rx="12" ry="9" fill="#fb7185"/><path d="M26 30c-4-10-4-18 2-18s6 4 2 8" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/><path d="M36 41v15M36 41l-8 10h8" fill="none" stroke="#f43f5e" stroke-width="3" stroke-linecap="round"/><polygon points="24,13 18,16 24,18" fill="#1e293b"/>'),
    "🦥": svgIcon('<path d="M8 20h48" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/><ellipse cx="34" cy="36" rx="16" ry="12" fill="#a8a29e"/><circle cx="22" cy="32" r="9" fill="#d6d3d1"/><path d="M22 20v10M42 20v12" stroke="#78716c" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="31" r="2" fill="#1e293b"/><circle cx="25" cy="31" r="2" fill="#1e293b"/>'),
    "🧃": svgIcon('<rect x="18" y="20" width="28" height="36" rx="4" fill="#fb923c" stroke="#c2410c" stroke-width="2"/><path d="M38 20V10h10" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="38" r="8" fill="#fde047"/>'),
    "🧍": svgIcon('<circle cx="32" cy="14" r="7" fill="#fbbf24"/><rect x="24" y="23" width="16" height="18" rx="6" fill="#3b82f6"/><path d="M27 41v15M37 41v15M24 27l-6 10M40 27l6 10" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>'),
    "🦨": svgIcon('<ellipse cx="32" cy="40" rx="16" ry="11" fill="#1e293b"/><path d="M44 36c8-12 6-22-4-20-6 2-4 10 0 14" fill="none" stroke="#1e293b" stroke-width="9" stroke-linecap="round"/><path d="M20 34c8-2 16-2 24 0" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="38" r="2" fill="#fff"/>'),
    "🦧": svgIcon('<ellipse cx="32" cy="40" rx="16" ry="14" fill="#ea580c"/><circle cx="32" cy="22" r="11" fill="#ea580c"/><ellipse cx="32" cy="24" rx="7" ry="6" fill="#fdba74"/><circle cx="29" cy="22" r="2" fill="#1e293b"/><circle cx="35" cy="22" r="2" fill="#1e293b"/>'),
    "🦪": svgIcon('<ellipse cx="32" cy="36" rx="22" ry="16" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5"/><ellipse cx="32" cy="38" rx="16" ry="10" fill="#f1f5f9"/><circle cx="32" cy="38" r="6" fill="#fef9c3" stroke="#eab308" stroke-width="1.5"/>'),
    "🥱": svgIcon('<circle cx="32" cy="32" r="22" fill="#fde047" stroke="#eab308" stroke-width="2"/><path d="M20 26c3-3 6-3 8 0M36 26c3-3 6-3 8 0" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="32" cy="40" rx="7" ry="9" fill="#991b1b"/><circle cx="42" cy="44" r="7" fill="#fbbf24" stroke="#d97706" stroke-width="1.5"/>'),
    "🥶": svgIcon('<circle cx="32" cy="32" r="22" fill="#7dd3fc" stroke="#0284c7" stroke-width="2"/><circle cx="24" cy="26" r="3" fill="#0f172a"/><circle cx="40" cy="26" r="3" fill="#0f172a"/><rect x="20" y="36" width="24" height="9" rx="4" fill="#fff" stroke="#0284c7" stroke-width="2"/><path d="M26 36v9M32 36v9M38 36v9" stroke="#0284c7" stroke-width="1.5"/>'),
    "🥵": svgIcon('<circle cx="32" cy="32" r="22" fill="#fb7185" stroke="#e11d48" stroke-width="2"/><circle cx="24" cy="26" r="3" fill="#1e293b"/><circle cx="40" cy="26" r="3" fill="#1e293b"/><path d="M24 38c4 4 12 4 16 0" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/><path d="M46 18c3 5 3 9 0 9s-3-4 0-9z" fill="#38bdf8"/>'),
  };
  function renderIcon(node, w) {
    const artSvg = customArt[w.emoji] || customArt[w.en];
    if (artSvg) node.innerHTML = artSvg;
    else node.textContent = w.emoji;
  }
  function show(w, speak = true) {
    selected = w;
    updateFavorite();
    renderIcon(art, w);
    art.classList.remove("pop");
    void art.offsetWidth;
    art.classList.add("pop");
    word.textContent = w[lang.value];
    word.toggleAttribute("data-own-reading", lang.value === "zh");
    pinyin.textContent = lang.value === "zh" ? V.pinyin(w.zh) : "";
    pillMap.en.setAttribute("aria-label", "English: " + w.en);
    pillMap.fr.setAttribute("aria-label", "Français: " + w.fr);
    pillMap.zh.setAttribute("aria-label", "Mandarin: " + w.zh);
    pillMap.yue.setAttribute("aria-label", "Cantonese: " + (w.yue || w.zh));
    other.textContent = [w.en, w.fr, w.zh]
      .filter((t) => t !== w[lang.value])
      .join(" · ");
    other.href =
      "../play/index.html?" + new URLSearchParams({ app: "hanzi", word: w.zh });
    other.setAttribute(
      "aria-label",
      "Trace " + w.zh + " · " + w.en + " · " + w.fr,
    );
    if (speak) say(w);
  }
  hero.append(
    E("div", { class: "controls center" }, [
      E("button", { text: "🔊 Listen", onclick: () => say(selected) }),
      favorite,
      E("button", {
        text: "🎲 Surprise me",
        onclick: () => {
          const list = entries();
          if (list.length) show(list[Math.floor(Math.random() * list.length)]);
          else B.status("Save a word first, or choose All words.");
        },
      }),
    ]),
  );
  function entries() {
    return V.words.filter(
      (w) =>
        (category.value === "All" || w.category === category.value) &&
        (!favoritesOnly || favorites.has(w.en)),
    );
  }
  function render(list = entries()) {
    visibleList = list;
    pageIndex = 0;
    renderPage();
    B.status(
      list.length
        ? list.length + " pictures to explore."
        : "No pictures here yet. Try another category or save some favorite words.",
    );
  }
  function renderPage() {
    const list = visibleList.slice(
      pageIndex * pageSize,
      (pageIndex + 1) * pageSize,
    );
    grid.replaceChildren(
      ...list.map((w) => {
        const glyph = E("span", { "aria-hidden": "true" });
        renderIcon(glyph, w);
        return E(
          "button",
          {
            class: "picture-tile",
            "aria-label": w[lang.value],
            onclick: () => show(w),
          },
          [glyph, E("strong", { text: w[lang.value] })],
        );
      }),
    );
    pager.replaceChildren();
    if (visibleList.length > pageSize) {
      const previous = E("button", {
        text: "← Previous",
        onclick: () => {
          pageIndex--;
          renderPage();
        },
      });
      const next = E("button", {
        text: "Next pictures →",
        onclick: () => {
          pageIndex++;
          renderPage();
        },
      });
      previous.disabled = pageIndex === 0;
      next.disabled = (pageIndex + 1) * pageSize >= visibleList.length;
      pager.append(
        previous,
        E("span", {
          role: "status",
          text:
            pageIndex + 1 + " / " + Math.ceil(visibleList.length / pageSize),
        }),
        next,
      );
    }
  }
  function letter(value) {
    setPictureMode("browse");
    const n = V.normalize(value);
    const list = entries().filter((w) =>
      V.normalize(
        lang.value === "zh" ? V.pinyin(w.zh) : w[lang.value],
      ).startsWith(n),
    );
    render(list);
    if (list.length) {
      cycle = n === lastLetter ? (cycle + 1) % list.length : 0;
      show(list[cycle]);
      lastLetter = n;
    } else B.status("No match yet. Try a different letter or category.");
  }
  function find() {
    setPictureMode("browse");
    const text = input.value.trim();
    result.replaceChildren();
    if (!text) {
      render();
      return;
    }
    if (isEmoji && [...text].length === 1) {
      letter(text);
      return;
    }
    const matches = V.lookup(text);
    const found = matches.length ? matches : V.lookupPinyin(text);
    if (found.length) {
      render(found);
      show(found[0]);
      return;
    }
    if (isEmoji) {
      const partial = entries().filter((w) =>
        [...w.aliases, w.fr, w.zh].some((value) =>
          V.normalize(value).includes(V.normalize(text)),
        ),
      );
      if (partial.length) {
        render(partial);
        return;
      }
    }
    const tokens = text.split(/\s+/);
    let known = 0;
    for (const token of tokens) {
      const w = V.lookup(token)[0] || V.lookupPinyin(token)[0];
      if (w) {
        known++;
        const glyph = E("span", { "aria-hidden": "true" });
        renderIcon(glyph, w);
        result.append(
          E("button", { class: "picture-tile", onclick: () => show(w) }, [
            glyph,
            E("strong", { text: w[lang.value] }),
          ]),
        );
      } else
        result.append(
          E("div", { class: "picture-tile" }, [
            E("span", { text: "❓" }),
            E("strong", { text: token }),
          ]),
        );
    }
    render(known ? [] : entries());
    B.status(
      known
        ? "Pictures for " +
            known +
            " of " +
            tokens.length +
            " words. Question marks mean a word is not in our vocabulary."
        : "That word is not in our vocabulary yet. Explore the pictures below.",
    );
  }
  const form = E("form", { class: "controls" }, [
    input,
    E("button", { class: "primary", type: "submit", text: "✨ Find" }),
    lang,
    category,
  ]);
  form.onsubmit = (e) => {
    e.preventDefault();
    find();
  };
  const favoritesFilter = E("button", {
    text: "☆ Favorites",
    type: "button",
    "aria-pressed": "false",
    onclick: () => {
      favoritesOnly = !favoritesOnly;
      favoritesFilter.setAttribute("aria-pressed", String(favoritesOnly));
      favoritesFilter.textContent = favoritesOnly
        ? "★ Favorites · show all"
        : "☆ Favorites";
      setPictureMode("browse");
      render();
    },
  });
  form.classList.add("picture-search");
  main.append(form, hero, result, status);
  if (isEmoji) {
    const alphabet = E("div", {
      class: "alphabet-grid",
      "aria-label": "Alphabet",
    });
    for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
      alphabet.append(
        E("button", {
          text: c,
          onclick: () => {
            input.value = c;
            letter(c);
          },
        }),
      );
    const alphabetWrap = E("div", { class: "alphabet-wrap" }, [
      E("button", {
        type: "button",
        class: "rail-arrow",
        "aria-label": "Scroll letters left",
        text: "◀",
        onclick: () => alphabet.scrollBy({ left: -240, behavior: "smooth" }),
      }),
      alphabet,
      E("button", {
        type: "button",
        class: "rail-arrow",
        "aria-label": "Scroll letters right",
        text: "▶",
        onclick: () => alphabet.scrollBy({ left: 240, behavior: "smooth" }),
      }),
    ]);
    main.append(alphabetWrap);
    input.oninput = find;
    document.addEventListener("keydown", (e) => {
      if (
        e.target.matches("input,textarea,select") ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (/^[a-zàâçéèêëîïôùûü]$/i.test(e.key)) {
        input.value = e.key;
        letter(e.key);
      }
    });
  }
  main.append(
    E("div", { class: "section-heading" }, [
      E("h2", { text: "A world of pictures" }),
      E("span", { class: "tag", text: V.words.length + " WORDS" }),
    ]),
    E("div", { class: "controls" }, [favoritesFilter]),
    grid,
    pager,
  );
  let challenge = null,
    answered = false,
    stars = 0;
  const quizPrompt = E("p", {
    class: "quiz-prompt",
    role: "status",
    text: "Listen, look, and find a friend.",
  });
  const choices = E("div", { class: "quiz-choices" });
  const reward = E("span", { class: "tag", text: "0 discoveries" });
  const quiz = E(
    "section",
    { class: "panel listening-game", "aria-label": "Listening game" },
    [
      E("div", { class: "section-heading" }, [
        E("h2", { text: "👂 Listen & find" }),
        reward,
      ]),
      quizPrompt,
      E("div", { class: "controls center" }, [
        E("button", {
          class: "primary",
          text: "▶ New round",
          onclick: newRound,
        }),
        E("button", {
          text: "🔊 Hear again",
          onclick: () => {
            if (challenge) say(challenge);
            else newRound();
          },
        }),
      ]),
      choices,
    ],
  );
  function newRound() {
    B.stop();
    answered = false;
    const seen = new Set();
    const pool = entries().filter((w) => {
      if (seen.has(w.emoji)) return false;
      seen.add(w.emoji);
      return true;
    });
    if (pool.length < 3) {
      quizPrompt.textContent =
        "Choose a category with at least three different pictures.";
      choices.replaceChildren();
      challenge = null;
      return;
    }
    const sample = [];
    while (sample.length < 3)
      sample.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    challenge = sample[Math.floor(Math.random() * sample.length)];
    quizPrompt.textContent = "Find: " + challenge[lang.value];
    choices.replaceChildren(
      ...sample.map((w) => {
        const glyph = E("span", { "aria-hidden": "true" });
        renderIcon(glyph, w);
        return E(
          "button",
          {
            class: "quiz-choice",
            "aria-label": w[lang.value],
            onclick: (event) => {
              if (answered) return;
              if (w === challenge) {
                answered = true;
                stars++;
                reward.textContent = stars + " discoveries";
                event.currentTarget.classList.add("correct");
                quizPrompt.textContent = "🌟 You found it! " + w[lang.value];
                show(w, false);
                say(w);
              } else {
                quizPrompt.textContent =
                  "Have another look. Find: " + challenge[lang.value];
                event.currentTarget.classList.add("try-again");
              }
            },
          },
          [glyph, E("small", { text: w[lang.value] })],
        );
      }),
    );
    say(challenge);
  }
  function resetQuiz() {
    challenge = null;
    choices.replaceChildren();
    quizPrompt.textContent = "Listen, look, and find a friend.";
  }
  category.onchange = () => {
    resetQuiz();
    lastLetter = "";
    render();
  };
  lang.addEventListener("change", () => {
    resetQuiz();
    lastLetter = "";
    cycle = 0;
    show(selected, false);
    render();
  });
  const browseBtn = E("button", {
    type: "button",
    class: "picture-mode-pill",
    "aria-pressed": "true",
    text: "🖼️ Browse Words",
    onclick: () => setPictureMode("browse"),
  });
  const listenBtn = E(
    "button",
    {
      type: "button",
      class: "picture-mode-pill",
      "aria-label": "Listen & find",
      "aria-pressed": "false",
      onclick: () => setPictureMode("listen"),
    },
    [E("span", { "aria-hidden": "true", text: "👂 " }), "Listen & find"],
  );
  const modeStrip = E(
    "div",
    {
      class: "picture-mode-strip",
      role: "group",
      "aria-label": "Picture activity mode",
    },
    [browseBtn, listenBtn],
  );
  function setPictureMode(mode) {
    const isListen = mode === "listen";
    browseBtn.setAttribute("aria-pressed", String(!isListen));
    listenBtn.setAttribute("aria-pressed", String(isListen));
    quiz.hidden = !isListen;
    grid.hidden = isListen;
    pager.hidden = isListen;
    result.hidden = isListen;
  }
  const help = main.parentNode.querySelector("dialog");
  help.append(
    E("p", {
      text: "Save words with the star and find them again in Favorites. Surprise me picks a word from your category. Listen & find gives you three different pictures; tap the word you hear. A retry costs nothing. New round starts another puzzle. Browse with Previous and Next pictures.",
    }),
  );
  main.querySelector(".section-heading").remove();
  form.append(favoritesFilter);
  main.querySelectorAll(".controls:empty").forEach((node) => {
    if (node !== result) node.remove();
  });
  const browser = E("div", { class: "picture-browser" }, [
    modeStrip,
    quiz,
    grid,
    pager,
    result,
    status,
  ]);
  setPictureMode("browse");
  const workspace = E("div", { class: "picture-workspace" }, [hero, browser]);
  const alphaWrap = main.querySelector(".alphabet-wrap");
  if (alphaWrap) {
    form.after(alphaWrap, workspace);
  } else {
    form.after(workspace);
  }
  art.onclick = () => show(selected);
  art.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      show(selected);
    }
  };
  show(selected, false);
  render();
})();
