(() => {
  const B = BabyApps,
    V = BabyVocabulary,
    E = B.el;
  const { main } = B.shell({
    title: "Camera Explorer",
    icon: "📷",
    subtitle: "Point, find a word, and discover how to say it.",
    help: "Use the camera, take a photo, or choose a picture. For best results use clear, large printed Chinese characters or pinyin on a light background. Recognition runs on this device; photos are never uploaded. First recognition may take a moment to prepare. Correct the recognized text before translating. Pinyin can have several meanings, so choose the intended word from the suggestions. Unknown Chinese still gets pinyin. Camera access needs HTTPS or localhost. Photo upload also works on desktop. No hidden shortcuts.",
    settings: B.chineseSetting(),
  });
  const video = E("video", {
      autoplay: "",
      playsinline: "",
      muted: "",
      hidden: "",
    }),
    image = E("img", {
      alt: "Photo selected for text recognition",
      hidden: "",
    });
  const hint = E("div", { class: "camera-hint" }, [
    E("span", { text: "🔎" }),
    E("small", { text: "What word will we find today?" }),
  ]);
  const preview = E("div", { class: "camera-preview" }, [hint, video, image]);
  const capture = E("button", {
      text: "📸 Capture",
      disabled: "",
      onclick: capturePhoto,
    }),
    scan = E("button", {
      class: "primary",
      text: "✨ Read picture",
      disabled: "",
      onclick: recognize,
    }),
    close = E("button", {
      text: "Close camera",
      hidden: "",
      onclick: stopCamera,
    });
  const camera = E("button", { text: "📷 Open camera", onclick: openCamera });
  const upload = E("input", {
    type: "file",
    accept: "image/*",
    "aria-label": "Choose a photo",
  });
  const phonePhoto = E("input", {
    type: "file",
    accept: "image/*",
    capture: "environment",
    "aria-label": "Take a photo",
  });
  const status = E("p", {
      id: "status",
      role: "status",
      class: "status",
      text: "Photos stay on this device.",
    }),
    progress = E("progress", {
      class: "recognition-progress",
      max: 1,
      value: 0,
      hidden: "",
    });
  const mode = E("select", { "aria-label": "Recognition language" });
  mode.append(
    E("option", {
      value: "chi_sim+chi_tra+eng",
      text: "Chinese characters + pinyin",
    }),
    E("option", { value: "eng", text: "Printed pinyin / Latin letters" }),
  );
  const text = E("textarea", {
    id: "recognizedText",
    rows: 3,
    placeholder: "Your discovered words appear here…",
    "aria-label": "Recognized text · editable",
  });
  const pinyin = E("p", { class: "pinyin" }),
    suggestions = E("div", { class: "tile-grid" }),
    result = E("div");
  const online = E("button", {
    text: "🌐 Translate this text online",
    hidden: "",
    onclick: onlineTranslate,
  });
  main.append(
    E("section", { class: "panel" }, [
      preview,
      E("div", { class: "controls" }, [
        camera,
        capture,
        close,
        E("label", { class: "button upload-label" }, [
          document.createTextNode("🖼 Choose photo"),
          upload,
        ]),
        E("label", { class: "button upload-label" }, [
          document.createTextNode("📸 Take photo"),
          phonePhoto,
        ]),
        mode,
        scan,
      ]),
      progress,
      status,
    ]),
    E("section", { class: "panel", style: "margin-top:20px" }, [
      E("label", {
        for: "recognizedText",
        text: "Your discovered text · tap to correct",
      }),
      text,
      pinyin,
      E("div", { class: "controls" }, [
        E("button", {
          class: "primary",
          text: "🌍 Translate words",
          onclick: translate,
        }),
        E("button", {
          text: "🔊 Read Chinese",
          onclick: () => {
            B.stop();
            const cleaned = B.cleanChineseGloss(
              String(text.value || "").replace(/[^\p{Script=Han}\p{N}，。！？、；：,\.!\?\s]+/gu, " "),
            );
            if (cleaned) B.speakChinese(cleaned);
            else B.status("No Chinese characters found to read.");
          },
        }),
        online,
      ]),
      suggestions,
      result,
    ]),
  );
  let stream = null,
    url = null,
    worker = null,
    workerMode = "",
    workerPromise = null,
    photo = null,
    version = 0,
    onlineController = null;
  function stopCamera() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    video.hidden = true;
    capture.disabled = true;
    close.hidden = true;
    if (!photo) hint.hidden = false;
  }
  async function openCamera() {
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      B.status(
        "Camera access needs HTTPS or localhost. You can still choose or take a photo.",
      );
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      video.hidden = false;
      image.hidden = true;
      hint.hidden = true;
      capture.disabled = false;
      close.hidden = false;
      B.status("Frame a clear word, then tap Capture.");
    } catch {
      stopCamera();
      B.status(
        "Camera unavailable or permission declined. Try Take photo or Choose photo.",
      );
    }
  }
  function clearResults() {
    version++;
    onlineController?.abort();
    result.replaceChildren();
    suggestions.replaceChildren();
    online.hidden = true;
    pinyin.textContent = "";
  }
  function setPhoto(blob) {
    clearResults();
    stopCamera();
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    photo = blob;
    image.src = url;
    image.hidden = false;
    hint.hidden = true;
    scan.disabled = false;
    B.status("Picture ready. Tap Read picture.");
  }
  function capturePhoto() {
    if (!video.videoWidth) {
      B.status("Wait for the camera picture to appear.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) setPhoto(blob);
    }, "image/png");
  }
  for (const file of [upload, phonePhoto])
    file.onchange = () => {
      if (file.files[0]) setPhoto(file.files[0]);
      file.value = "";
    };
  async function getWorker() {
    if (worker && workerMode === mode.value) return worker;
    if (workerPromise) return workerPromise;
    workerPromise = (async () => {
      if (worker) await worker.terminate();
      worker = null;
      workerMode = mode.value;
      worker = await Tesseract.createWorker(workerMode, 1, {
        workerPath: new URL("../assets/vendor/ocr/worker.min.js", location.href)
          .href,
        corePath: new URL("../assets/vendor/ocr/core/", location.href).href,
        langPath: new URL("../assets/vendor/ocr/lang", location.href).href,
        workerBlobURL: false,
        logger: (event) => {
          if (event.status === "recognizing text") {
            progress.value = event.progress;
            B.status(
              "Reading your picture… " + Math.round(event.progress * 100) + "%",
            );
          } else B.status("Preparing the reader…");
        },
      });
      return worker;
    })();
    try {
      return await workerPromise;
    } finally {
      workerPromise = null;
    }
  }
  async function recognize() {
    if (!photo) return;
    const id = ++version,
      selectedPhoto = photo;
    scan.disabled = true;
    mode.disabled = true;
    progress.hidden = false;
    B.status("Preparing the reader on your device…");
    let readerReady = false;
    try {
      const reader = await getWorker();
      readerReady = true;
      const bitmap = await createImageBitmap(selectedPhoto);
      const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width * scale;
      canvas.height = bitmap.height * scale;
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const data = await reader.recognize(canvas);
      if (id !== version) return;
      text.value = data.data.text.trim();
      if (!text.value) {
        B.status(
          "No clear words found. Try brighter light and a closer picture.",
        );
        return;
      }
      translate();
      B.status("Words found! Check the text and correct it if needed.");
    } catch {
      if (id === version)
        B.status(
          !readerReady &&
            typeof navigator !== "undefined" &&
            navigator.onLine === false
            ? "Offline OCR files are not cached yet. Connect once to finish downloading offline packs."
            : "The reader could not open this image. Try a smaller, clearer photo.",
        );
    } finally {
      scan.disabled = false;
      mode.disabled = false;
      progress.hidden = true;
    }
  }
  function display(r) {
    result.replaceChildren(
      E("div", { class: "controls" }, [
        E("button", {
          text: "🔊 Listen all languages",
          onclick: () => {
            B.stop();
            const cleanedZh = B.cleanChineseGloss(r.zh);
            B.speakMultilingual(
              cleanedZh ? { ...r, zh: cleanedZh } : { en: r.en, fr: r.fr },
              "zh",
            );
          },
        }),
      ]),
    );
    for (const [lang, label] of Object.entries({
      en: "English",
      fr: "Français",
      zh: "中文",
    }))
      result.append(
        E("div", { class: "translation-card" }, [
          E("span", { class: "tag", text: label }),
          E("p", { class: "translated", text: r[lang] }),
          E("button", {
            text: "🔊 Listen",
            onclick: () => {
              B.stop();
              if (lang === "zh") {
                const cleaned = B.cleanChineseGloss(r[lang]);
                if (cleaned) B.speakChinese(cleaned);
              } else B.speak(r[lang], B.voiceLang(lang));
            },
          }),
        ]),
      );
    BabyTranslate.save(r);
  }
  let cedictPromise = null;
  function loadCedict() {
    if (!cedictPromise) {
      cedictPromise = fetch(
        new URL("../assets/mandarin/words.json", location.href),
      )
        .then((res) => {
          if (!res.ok) throw Error();
          return res.json();
        })
        .catch(() => {
          cedictPromise = null;
          return null;
        });
    }
    return cedictPromise;
  }
  function displayCedict(rows, value) {
    result.replaceChildren(
      ...rows.slice(0, 4).map(([simple, trad, sound, meaning]) =>
        E("div", { class: "translation-card" }, [
          E("span", { class: "tag", text: "Offline Mandarin Dictionary" }),
          E("p", {
            class: "translated",
            text: simple + (simple === trad ? "" : " · " + trad),
          }),
          E("p", { class: "pinyin", text: sound }),
          E("p", { text: meaning }),
          E("button", {
            text: "🔊 Read Chinese",
            onclick: () => {
              B.stop();
              B.speakChinese(simple);
            },
          }),
        ]),
      ),
    );
    B.status(
      "Found “" +
        value +
        "” in our offline Mandarin dictionary. Photos stay on this device.",
    );
  }
  function displayDictionary(results, value) {
    const cards = [];
    for (const { target, entries } of results) {
      if (!entries.length) continue;
      const label = { en: "English", fr: "Français", zh: "中文" }[target];
      const section = E("div", { class: "translation-card" }, [
        E("span", { class: "tag", text: "Offline Dictionary · " + label }),
      ]);
      for (const [sense, list] of entries.slice(0, 3)) {
        const rawTerms = list.split(" | ");
        const terms =
          target === "zh"
            ? rawTerms.map((t) => B.cleanChineseGloss(t)).filter(Boolean)
            : rawTerms;
        if (!terms.length) continue;
        section.append(
          E("p", { class: "translated", text: terms.join(" · ") }),
        );
        if (target === "zh") {
          section.append(
            E("p", { class: "pinyin", text: V.pinyin(terms.join(" · ")) }),
          );
        }
        if (sense) section.append(E("p", { text: sense }));
        section.append(
          E("button", {
            text: "🔊 Listen",
            onclick: () => {
              B.stop();
              if (target === "zh") B.speakChinese(terms[0]);
              else B.speak(terms[0], B.voiceLang(target));
            },
          }),
        );
      }
      cards.push(section);
    }
    if (!cards.length) return false;
    result.replaceChildren(...cards);
    B.status(
      "Found “" +
        value +
        "” in our offline dictionary. Photos stay on this device.",
    );
    return true;
  }
  function translate() {
    clearResults();
    const value = text.value.trim();
    if (!value) return;
    const isHan = /\p{Script=Han}/u.test(value);
    pinyin.textContent = isHan ? V.pinyin(value) : value;
    const direct = V.lookup(value),
      matches = direct.length ? direct : V.lookupPinyin(value);
    if (matches.length) {
      suggestions.replaceChildren(
        ...matches.map((w) =>
          E(
            "button",
            {
              class: "picture-tile",
              onclick: () => {
                text.value = w.zh;
                pinyin.textContent = V.pinyin(w.zh);
                display(BabyTranslate.offline(w.zh, "zh"));
              },
            },
            [
              E("span", { text: w.emoji }),
              E("strong", { text: w.zh + " · " + w.en }),
            ],
          ),
        ),
      );
      if (matches.length === 1)
        display(BabyTranslate.offline(matches[0].zh, "zh"));
      B.status(
        matches.length > 1
          ? "Pinyin can have several meanings. Choose your word."
          : "Found in our offline collection.",
      );
    } else {
      online.hidden = false;
      const id = version;
      if (isHan) {
        B.status(
          "Pinyin is shown above. Checking offline Mandarin dictionary…",
        );
        const cleanHan = value.replace(/[\s\p{P}\p{S}]+/gu, "");
        loadCedict().then((rows) => {
          if (id !== version || !rows) {
            if (id === version) {
              B.status(
                "Pinyin is shown above. This phrase is outside our offline translation collection. Photos stay on this device.",
              );
            }
            return;
          }
          const exact = rows.filter(
            ([s, t]) =>
              s === value ||
              t === value ||
              (cleanHan && (s === cleanHan || t === cleanHan)),
          );
          if (exact.length) {
            displayCedict(exact, cleanHan || value);
          } else {
            B.status(
              "Pinyin is shown above. This phrase is outside our offline translation collection. Photos stay on this device.",
            );
          }
        });
      } else if (
        typeof BabyDictionary !== "undefined" &&
        value.split(/\s+/).length <= 3
      ) {
        B.status("Checking offline dictionary…");
        const detected = V.detect(value, "en");
        const langs = detected === "fr" ? ["fr", "en"] : ["en", "fr"];
        (async () => {
          for (const lang of langs) {
            try {
              const res = await BabyDictionary.lookup(value, lang);
              if (id !== version) return;
              if (displayDictionary(res, value)) return;
            } catch {}
          }
          if (id === version) {
            B.status(
              "Pinyin is shown above. This phrase is outside our offline translation collection. Photos stay on this device.",
            );
          }
        })();
      } else {
        B.status(
          "Pinyin is shown above. This phrase is outside our offline translation collection. Photos stay on this device.",
        );
      }
    }
  }
  async function onlineTranslate() {
    const value = text.value.trim();
    if (!value) return;
    if (!/\p{Script=Han}/u.test(value)) {
      B.status(
        "Pinyin is ambiguous. Choose a known suggestion or enter Chinese characters before trying online.",
      );
      return;
    }
    const id = ++version;
    onlineController?.abort();
    const controller = new AbortController();
    onlineController = controller;
    online.disabled = true;
    const timeout = setTimeout(() => controller.abort(), 15000);
    B.status("Sending only the text for translation…");
    try {
      const r = await BabyTranslate.online(value, "zh", controller.signal);
      if (id === version) {
        display(r);
        B.status("Text translated online. Photo stayed on this device.");
      }
    } catch (e) {
      if (id === version)
        B.status(
          e.name === "AbortError"
            ? "Request timed out. Try again when connected."
            : e.message,
        );
    } finally {
      clearTimeout(timeout);
      online.disabled = false;
    }
  }
  text.oninput = () => {
    clearResults();
    pinyin.textContent = /\p{Script=Han}/u.test(text.value)
      ? V.pinyin(text.value)
      : text.value;
  };
  window.addEventListener("pagehide", () => {
    stopCamera();
    if (url) URL.revokeObjectURL(url);
    worker?.terminate();
    onlineController?.abort();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopCamera();
  });
})();
