(() => {
  const B = BabyApps,
    E = B.el;
  const { main, dialog } = B.shell({
    title: "Story Shelf",
    icon: "📚",
    help: "Choose a cover. Tap a word to start there. Import a UTF-8 Markdown file with a # title and --- between pages. Put a picture on a page with ![description](data:image/png;base64,...). JSON backups restore your imported stories. Reading position lasts until you leave the reader.",
    settings: B.chineseSetting(),
  });
  const lang = B.languageSelect(),
    level = E("select", { "aria-label": "Reading level" }),
    collection = E("select", { "aria-label": "Story collection" });
  [
    "All levels",
    "First words",
    "Short sentences",
    "Short stories",
    "Longer stories",
    "Advanced stories",
  ].forEach((s, i) => level.append(E("option", { value: i, text: s })));
  [
    ["all", "All stories"],
    ["aesop", "Aesop & Fables"],
    ["chinese", "Chinese Fables"],
    ["monkey-king", "Monkey King"],
    ["curious", "Curious Milo"],
    ["stem", "STEM Stories"],
    ["classics", "Classic Tales"],
  ].forEach(([value, text]) =>
    collection.append(E("option", { value, text })),
  );
  const search = E("input", {
    type: "search",
    placeholder: "Find a book",
    "aria-label": "Find a book",
  });
  const shelf = E("section", { class: "book-shelf" }),
    bookView = E("section", { class: "book-view", hidden: "" });
  const pager = E("nav", { class: "controls center" }),
    controls = E("div", { class: "controls" }, [lang, collection, level, search]);
  const message = E("p", { role: "status", class: "status" });
  const library = E("section", {}, [controls, shelf, pager]);
  main.append(library, bookView, message);
  let offsets = [];
  let imports = [],
    book = null,
    page = 0,
    word = 0,
    revision = 0,
    playing = false,
    tiles = [],
    pageIndex = 0;
  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open("little-story-shelf", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("stories", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  function current() {
    return book[lang.value];
  }
  function stop() {
    revision++;
    playing = false;
    B.stop();
  }
  function collectionOf(item) {
    if (item.collection) return item.collection;
    if (item.id.startsWith("fontaine-") || item.id === "crow") return "aesop";
    if (item.id === "echo") return "stem";
    if (item.id.startsWith("hanfei-") || ["needle", "snake", "shell", "tiger", "boat"].includes(item.id)) return "chinese";
    return "classics";
  }
  function catalog() {
    return [...imports, ...StoryLibrary].filter(
      (item) =>
        item[lang.value] &&
        (collection.value === "all" || collectionOf(item) === collection.value) &&
        (!Number(level.value) || item.level === Number(level.value)) &&
        item[lang.value].title
          .toLowerCase()
          .includes(search.value.toLowerCase()),
    );
  }
  function imgSrc(item, index) {
    const path = item.images[index];
    return path?.startsWith("data:")
      ? path
      : path
        ? "../assets/books/" + path
        : null;
  }
  function illustration(item, index) {
    const src = imgSrc(item, index);
    if (src) return E("img", { src, alt: item.alt?.[index] || "" });
    if (item.scene) {
      const icons =
        typeof Intl.Segmenter === "function"
          ? [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(item.scene)]
              .map((s) => s.segment)
              .filter((s) => s.trim())
          : [...item.scene];
      return E(
        "div",
        { class: "fable-scene", "aria-hidden": "true" },
        icons.map((icon, i) =>
          E("span", {
            class: i === index % icons.length ? "in-focus" : "",
            text: icon,
          }),
        ),
      );
    }
    return E("span", { class: "cover-art", text: "📖" });
  }
  function cover(item) {
    return illustration(item, 0);
  }
  function showShelf() {
    stop();
    book = null;
    bookView.hidden = true;
    library.hidden = false;
    message.textContent = "";
    const list = catalog();
    pageIndex = Math.max(
      0,
      Math.min(pageIndex, Math.ceil(list.length / 6) - 1),
    );
    shelf.replaceChildren(
      ...list
        .slice(pageIndex * 6, pageIndex * 6 + 6)
        .map((item) =>
          E("button", { class: "book-cover", "data-collection": collectionOf(item), onclick: () => open(item) }, [
            cover(item),
            E("strong", { text: item[lang.value].title }),
            E("small", { text: "Level " + item.level }),
          ]),
        ),
    );
    pager.replaceChildren();
    if (list.length > 6) {
      const prev = E("button", {
        text: "←",
        "aria-label": "Previous covers",
        onclick: () => {
          pageIndex--;
          showShelf();
        },
      });
      const next = E("button", {
        text: "→",
        "aria-label": "Next covers",
        onclick: () => {
          pageIndex++;
          showShelf();
        },
      });
      prev.disabled = pageIndex === 0;
      next.disabled = (pageIndex + 1) * 6 >= list.length;
      pager.append(
        prev,
        E("span", { text: pageIndex + 1 + " / " + Math.ceil(list.length / 6) }),
        next,
      );
    } else if (!list.length) message.textContent = "No matching books.";
  }
  function open(item) {
    stop();
    book = item;
    page = word = 0;
    library.hidden = true;
    bookView.hidden = false;
    renderPage();
  }
  const play = E("button", {
    class: "primary",
    text: "▶ Read",
    onclick: () => {
      if (playing) {
        stop();
        play.textContent = "▶ Continue";
      } else read();
    },
  });
  function highlight(end = word + 1) {
    tiles.forEach((tile, i) =>
      tile.classList.toggle("reading", i >= word && i < end),
    );
  }
  function renderPage() {
    const entry = current(),
      isCantonese = lang.value === "zh" && B.voiceLang("zh") === "zh-HK",
      paragraph = E("div", {
        class: "book-text",
        lang: isCantonese ? "zh-HK" : lang.value,
      });
    if (isCantonese) paragraph.setAttribute("data-own-reading", "");
    tiles = [];
    offsets = [];
    let offset = 0;
    const segments =
      typeof Intl.Segmenter === "function"
        ? [
            ...new Intl.Segmenter(lang.value, { granularity: "word" }).segment(
              entry.pages[page],
            ),
          ].map((s) => [s.segment, s.isWordLike])
        : (
            entry.pages[page].match(
              lang.value === "zh"
                ? /[\p{Script=Han}]|[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu
                : /[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu,
            ) || []
          ).map((s) => [s, /[\p{L}\p{N}]/u.test(s)]);
    for (const [segment, isWord] of segments) {
      const start = offset;
      offset += segment.length;
      if (!isWord) {
        paragraph.append(segment);
        continue;
      }
      offsets.push(start);
      const index = tiles.length,
        tile = E("span", {
          text: segment,
          onclick: () => {
            stop();
            word = index;
            read();
          },
        });
      tiles.push(tile);
      paragraph.append(tile);
    }
    const prev = E("button", { text: "← Page", onclick: () => turn(-1) }),
      next = E("button", { text: "Page →", onclick: () => turn(1) });
    prev.disabled = !page;
    next.disabled = page === entry.pages.length - 1;
    play.textContent = playing ? "Ⅱ Pause" : "▶ Read";
    const art = illustration(book, page);
    bookView.replaceChildren(
      E("div", { class: "controls" }, [
        E("button", { text: "← Library", onclick: showShelf }),
        E("h2", { text: entry.title }),
      ]),
      E("div", { class: "book-spread" }, [art, paragraph]),
      E("nav", { class: "controls center" }, [
        prev,
        play,
        E("span", { text: page + 1 + " / " + entry.pages.length }),
        next,
        ...(book.labLink
          ? [E("a", { class: "button", href: book.labLink, text: "🔬 Try the Lab!" })]
          : []),
      ]),
      E("small", { class: "credit" }, [
        entry.credit || "Imported story",
        ...(entry.url
          ? [
              document.createTextNode(" · "),
              E("a", { href: entry.url, text: "Source" }),
              ...(entry.license
                ? [
                    document.createTextNode(" · "),
                    E("a", { href: entry.license, text: "License" }),
                  ]
                : []),
            ]
          : []),
      ]),
    );
    if (entry.original)
      bookView.append(
        E("details", { class: "original-passage" }, [
          E("summary", { text: "读一读原文" }),
          E("p", { lang: "zh-Hans", text: entry.original }),
        ]),
      );
    message.textContent = "";
    highlight();
  }
  function turn(delta) {
    stop();
    page += delta;
    word = 0;
    renderPage();
  }
  async function read() {
    const token = ++revision;
    playing = true;
    play.textContent = "Ⅱ Pause";
    while (token === revision && book) {
      if (word >= tiles.length) {
        if (page + 1 >= current().pages.length) {
          playing = false;
          word = 0;
          play.textContent = "▶ Read page again";
          message.textContent = "The end.";
          return;
        }
        page++;
        word = 0;
        renderPage();
        continue;
      }
      const text = current().pages[page],
        start = offsets[word];
      const remaining = text.slice(start).replace(/\n/g, " ");
      // Preserve punctuation and spaces within each utterance. A word boundary
      // is optional on device voices, so highlight the phrase until one arrives.
      const sentence =
        typeof Intl.Segmenter === "function"
          ? new Intl.Segmenter(lang.value, { granularity: "sentence" })
              .segment(remaining)
              [Symbol.iterator]()
              .next().value.segment
          : remaining.match(/^[\s\S]*?[.!?。！？]+[”’»"]*|^[\s\S]+/u)[0];
      let after = word + 1;
      const maxChunkChars = lang.value === "zh" ? 80 : 220;
      while (
        after < tiles.length &&
        offsets[after] < start + sentence.length &&
        offsets[after] - start < maxChunkChars
      )
        after++;
      const chunk = text.slice(
        start,
        Math.min(start + sentence.length, offsets[after] ?? text.length),
      );
      highlight(after);
      tiles[word].scrollIntoView({ block: "nearest" });
      const ok = await B.speak(
        chunk.replace(/\n/g, " "),
        B.voiceLang(lang.value),
        activeNarratorURI(),
        {
          boundary: (event) => {
            if (
              token !== revision ||
              event.name === "sentence" ||
              !Number.isInteger(event.charIndex)
            )
              return;
            while (
              word + 1 < after &&
              offsets[word + 1] <= start + event.charIndex
            )
              word++;
            highlight();
            tiles[word].scrollIntoView({ block: "nearest" });
          },
        },
      );
      if (token !== revision) return;
      if (!ok) {
        playing = false;
        play.textContent = "▶ Try reading";
        message.textContent =
          B.voiceLang(lang.value) === "zh-HK"
            ? "A Cantonese voice is unavailable. Add one in your device’s speech settings."
            : "A speech voice for this language is unavailable.";
        return;
      }
      word = after;
    }
  }
  [lang, collection, level].forEach((node) =>
    node.addEventListener("change", () => {
      pageIndex = 0;
      showShelf();
    }),
  );
  search.oninput = () => {
    pageIndex = 0;
    showShelf();
  };
  function markdown(name, text) {
    const heading = text.match(/^#\s+(.+)$/m),
      parts = text
        .replace(/^#\s+.+$/m, "")
        .trim()
        .split(/\n\s*---\s*\n/);
    const images = [],
      alt = [],
      pages = parts.map((part) => {
        let image = "",
          label = "";
        const content = part
          .replace(
            /!\[([^\]]*)\]\((data:image\/(?:png|jpeg|webp);base64,[a-z\d+/=]+)\)/i,
            (_, a, src) => {
              image = src;
              label = a;
              return "";
            },
          )
          .trim();
        images.push(image);
        alt.push(label);
        return content;
      });
    return {
      id:
        (typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function" &&
          crypto.randomUUID()) ||
        "story-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10),
      level: Number(level.value) || 1,
      images,
      alt,
      [lang.value]: {
        title: heading?.[1] || name.replace(/\.[^.]*$/, ""),
        pages,
        credit: "Imported story",
      },
    };
  }
  function validate(item) {
    if (
      !item ||
      typeof item.id !== "string" ||
      !Number.isInteger(item.level) ||
      item.level < 1 ||
      item.level > 5 ||
      !Array.isArray(item.images) ||
      !item.images.every(
        (s) =>
          s === "" ||
          /^data:image\/(png|webp|jpeg);base64,[a-z\d+/=]+$/i.test(s),
      )
    )
      throw Error("Invalid story or illustration.");
    const result = {
      id: item.id,
      images: item.images,
      level: item.level,
      alt: Array.isArray(item.alt) ? item.alt.map(String) : [],
      ...(typeof item.collection === "string" ? { collection: item.collection } : {}),
      ...(typeof item.scene === "string" ? { scene: item.scene } : {}),
      ...(typeof item.labLink === "string" && /^\.\.\//.test(item.labLink) ? { labLink: item.labLink } : {}),
    };
    const languages = ["en", "fr", "zh"].filter((l) => item[l]);
    if (!languages.length)
      throw Error("Choose an English, French or Chinese story.");
    for (const l of languages) {
      const e = item[l];
      if (
        typeof e.title !== "string" ||
        !Array.isArray(e.pages) ||
        !e.pages.length ||
        !e.pages.every((p) => typeof p === "string" && p.trim()) ||
        e.pages.length !== item.images.length
      )
        throw Error("Each page needs text.");
      result[l] = { title: e.title, pages: e.pages, credit: "Imported story" };
    }
    return result;
  }
  async function refresh() {
    const db = await database;
    imports = await new Promise((res, rej) => {
      const q = db.transaction("stories").objectStore("stories").getAll();
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
    showShelf();
  }
  const upload = E("input", {
    type: "file",
    accept: ".md,.txt,.json",
    multiple: "",
    "aria-label": "Import Markdown or library backup",
  });
  upload.onchange = async () => {
    try {
      const incoming = [];
      for (const f of upload.files) {
        const content = await f.text();
        if (/\.json$/i.test(f.name)) {
          const backup = JSON.parse(content);
          if (
            backup.format !== "baby-story-shelf-1" ||
            !Array.isArray(backup.books)
          )
            throw Error("Unknown backup format.");
          incoming.push(...backup.books.map(validate));
        } else incoming.push(validate(markdown(f.name, content)));
      }
      const db = await database;
      await new Promise((res, rej) => {
        const tx = db.transaction("stories", "readwrite");
        tx.oncomplete = res;
        tx.onabort = () => rej(tx.error);
        incoming.forEach((b) => tx.objectStore("stories").put(b));
      });
      await refresh();
      message.textContent = "Imported " + incoming.length + " stories.";
    } catch (e) {
      message.textContent = "Import failed. " + e.message;
    } finally {
      upload.value = "";
    }
  };
  function backup() {
    const a = E("a", {
      download: "story-shelf.json",
      href: URL.createObjectURL(
        new Blob(
          [JSON.stringify({ format: "baby-story-shelf-1", books: imports })],
          { type: "application/json" },
        ),
      ),
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const manage = E("dialog", { class: "settings-dialog" }, [
    E("h2", { text: "My books" }),
    E("p", {
      text: "Import Markdown in the selected language. Use a # title and put --- on its own line between pages. Export saves all your imported books and their pictures.",
    }),
    upload,
    E("button", { text: "Export my books", onclick: backup }),
    E("button", { text: "Done", onclick: () => manage.close() }),
  ]);
  document.body.append(manage);
  controls.append(
    E("button", { text: "My books", onclick: () => manage.showModal() }),
  );
  const voiceMenu = E("select", { id: "readerVoice" });
  const voiceWarn = E("p", { class: "muted", role: "status" });
  const voiceKey = () =>
    "readerVoice." + (B.voiceLang(lang.value) === "zh-HK" ? "yue" : lang.value);
  function activeNarratorURI() {
    const locale = B.voiceLang(lang.value);
    const available = B.rankVoices(locale);
    const stored = B.load(voiceKey(), "");
    if (!stored) return null;
    const match = available.find((v) => v.voiceURI === stored);
    if (!match) return null;
    if (
      B.isLowQualityVoice?.(match) &&
      available.some((v) => !B.isLowQualityVoice?.(v))
    ) {
      return null;
    }
    return match.voiceURI;
  }
  function voices() {
    const locale = B.voiceLang(lang.value);
    const available = B.rankVoices(locale);
    voiceMenu.replaceChildren(
      E("option", { value: "", text: "Device default" }),
      ...available.map((v) =>
        E("option", {
          value: v.voiceURI,
          text:
            v.name +
            " · " +
            v.lang +
            (B.isLowQualityVoice?.(v) ? " (robotic)" : ""),
        }),
      ),
    );
    const safeStored = activeNarratorURI();
    voiceMenu.value = safeStored || "";
    const chosen = B.chooseVoice(locale, safeStored);
    if (!chosen) {
      voiceWarn.textContent =
        "No narrator voice installed for " + locale + " on this device.";
    } else if (B.isLowQualityVoice?.(chosen)) {
      voiceWarn.textContent =
        "Only a robotic narrator (" +
        chosen.name +
        ") is available. Install a natural voice in device settings for clearest story reading.";
    } else {
      voiceWarn.textContent = "";
    }
    voiceWarn.hidden = !voiceWarn.textContent;
  }
  voiceMenu.onchange = () => {
    B.save(voiceKey(), voiceMenu.value);
    voices();
  };
  dialog.append(
    E("label", { for: "readerVoice", text: "Story narrator" }),
    voiceMenu,
    voiceWarn,
  );
  lang.addEventListener("change", voices);
  document.addEventListener("babyvoiceschanged", voices);
  document.addEventListener("babyvoiceprefchanged", voices);
  function syncVoiceMode() {
    voices();
    if (lang.value !== "zh") return;
    if (playing) {
      stop();
      play.textContent = "▶ Continue";
    }
    const textEl = bookView.querySelector(".book-text");
    if (textEl) {
      const isCantonese = B.voiceLang("zh") === "zh-HK";
      textEl.lang = isCantonese ? "zh-HK" : "zh";
      textEl.toggleAttribute("data-own-reading", isCantonese);
      if (isCantonese) {
        textEl.querySelectorAll("[data-reading]").forEach((n) => delete n.dataset.reading);
      } else {
        textEl.querySelectorAll("span").forEach((n) => {
          if (/\p{Script=Han}/u.test(n.textContent))
            n.dataset.reading = window.PinyinGuide?.reading(n.textContent) || "";
        });
      }
    }
  }
  document.addEventListener("babychinesevoicechanged", syncVoiceMode);
  document.addEventListener("babyspeechmodechanged", syncVoiceMode);
  window.addEventListener("pageshow", voices);
  window.addEventListener("online", voices);
  window.addEventListener("offline", voices);
  voices();
  showShelf();
  refresh().catch(() => {
    message.textContent =
      "Browser storage unavailable. Preloaded books are ready.";
  });
  window.addEventListener("pagehide", stop);
})();
