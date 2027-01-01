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

  // -------------------------------------------------------------------------
  // 50 Offline Character Detective & Tone Challenges via ExerciseKit
  // -------------------------------------------------------------------------
  const CAM_STORAGE = "baby_camera_detective";
  const CAM_ITEMS = [
    ["苹果", "píng guǒ", "apple (pomme)", "zh", "🍎", "Tone 2 + Tone 3"],
    ["太阳", "tài yáng", "sun (soleil)", "zh", "☀️", "Tone 4 + Tone 2"],
    ["月亮", "yuè liang", "moon (lune)", "zh", "🌙", "Tone 4 + neutral"],
    ["蝴蝶", "hú dié", "butterfly (papillon)", "zh", "🦋", "Tone 2 + Tone 2"],
    ["老虎", "lǎo hǔ", "tiger (tigre)", "zh", "🐯", "Tone 3 + Tone 3"],
    ["大象", "dà xiàng", "elephant (éléphant)", "zh", "🐘", "Tone 4 + Tone 4"],
    ["兔子", "tù zi", "rabbit (lapin)", "zh", "🐰", "Tone 4 + neutral"],
    ["熊猫", "xióng māo", "panda (panda)", "zh", "🐼", "Tone 2 + Tone 1"],
    ["水", "shuǐ", "water (eau) · Radical 氵", "zh", "💧", "Tone 3 dipping"],
    ["火", "huǒ", "fire (feu) · Radical 火", "zh", "🔥", "Tone 3 dipping"],
    ["木", "mù", "wood / tree · Radical 木", "zh", "🪵", "Tone 4 falling"],
    ["山", "shān", "mountain (montagne)", "zh", "⛰️", "Tone 1 flat"],
    ["花", "huā", "flower (fleur)", "zh", "🌸", "Tone 1 flat"],
    ["树", "shù", "tree (arbre)", "zh", "🌳", "Tone 4 falling"],
    ["鱼", "yú", "fish (poisson)", "zh", "🐟", "Tone 2 rising"],
    ["鸟", "niǎo", "bird (oiseau)", "zh", "🐦", "Tone 3 dipping"],
    ["书", "shū", "book (livre)", "zh", "📖", "Tone 1 flat"],
    ["茶", "chá", "tea (thé)", "zh", "🍵", "Tone 2 rising"],
    ["海", "hǎi", "ocean (mer) · Radical 氵", "zh", "🌊", "Tone 3 dipping"],
    ["星", "xīng", "star (étoile) · Radical 日", "zh", "⭐", "Tone 1 flat"],
    ["云", "yún", "cloud (nuage)", "zh", "☁️", "Tone 2 rising"],
    ["雨", "yǔ", "rain (pluie)", "zh", "🌧️", "Tone 3 dipping"],
    ["雪", "xuě", "snow (neige)", "zh", "❄️", "Tone 3 dipping"],
    ["风", "fēng", "wind (vent)", "zh", "🍃", "Tone 1 flat"],
    ["心", "xīn", "heart (cœur) · Radical 心", "zh", "❤️", "Tone 1 flat"],
    ["手", "shǒu", "hand (main) · Radical 扌", "zh", "✋", "Tone 3 dipping"],
    ["口", "kǒu", "mouth (bouche) · Radical 口", "zh", "👄", "Tone 3 dipping"],
    ["目", "mù", "eye (œil) · Radical 目", "zh", "👁️", "Tone 4 falling"],
    ["朋友", "péng you", "friend (ami)", "zh", "🤝", "Tone 2 + neutral"],
    ["老师", "lǎo shī", "teacher (professeur)", "zh", "👩‍🏫", "Tone 3 + Tone 1"],
    ["学校", "xué xiào", "school (école)", "zh", "🏫", "Tone 2 + Tone 4"],
    ["图书馆", "tú shū guǎn", "library (bibliothèque)", "zh", "📚", "Tone 2 + 1 + 3"],
    ["火车", "huǒ chē", "train (train)", "zh", "🚂", "Tone 3 + Tone 1"],
    ["飞机", "fēi jī", "airplane (avion)", "zh", "✈️", "Tone 1 + Tone 1"],
    ["自行车", "zì xíng chē", "bicycle (vélo)", "zh", "🚲", "Tone 4 + 2 + 1"],
    ["bonjour", "bohn-zhoor", "hello (你好)", "fr", "👋", "French greeting"],
    ["pomme", "pohm", "apple (苹果)", "fr", "🍎", "French noun"],
    ["étoile", "ay-twahl", "star (星星)", "fr", "⭐", "French acute accent é"],
    ["lumière", "loo-myehr", "light (光)", "fr", "💡", "French grave accent è"],
    ["papillon", "pah-pee-yohn", "butterfly (蝴蝶)", "fr", "🦋", "French double-l sound"],
    ["rivière", "ree-vyehr", "river (河流)", "fr", "🏞️", "French grave accent è"],
    ["forêt", "foh-reh", "forest (森林)", "fr", "🌲", "French circumflex ê"],
    ["chanson", "shahn-sohn", "song (歌)", "fr", "🎵", "French nasal -on"],
    ["planet", "plan-it", "planet (行星 · planète)", "en", "🪐", "English science word"],
    ["energy", "en-er-jee", "energy (能量 · énergie)", "en", "⚡", "English physics word"],
    ["compass", "kum-pus", "compass (指南针 · boussole)", "en", "🧭", "Navigation word"],
    ["bridge", "brij", "bridge (桥 · pont)", "en", "🌉", "Engineering word"],
    ["lantern", "lan-tern", "lantern (灯笼 · lanterne)", "en", "🏮", "Festival word"],
    ["rainbow", "rayn-boh", "rainbow (彩虹 · arc-en-ciel)", "en", "🌈", "Compound noun"],
    ["science", "sy-uhns", "science (科学 · science)", "en", "🔬", "EN/FR cognate"],
  ];

  const camBank = ExerciseKit.createBank({
    seed: "camera-detective-v1",
    count: 50,
    makeExercise: (idx, rng, tier) => {
      const [word, reading, meaning, lang, emoji, toneNote] = CAM_ITEMS[idx];
      const askTone = lang === "zh" && idx % 3 === 1;
      const answer = askTone ? `${reading} (${toneNote})` : meaning;
      const distractors = [];
      const used = new Set([answer]);
      for (let k = 0; k < 25 && distractors.length < 3; k++) {
        const cand = CAM_ITEMS[(idx + k * 5 + rng.int(1, 11)) % CAM_ITEMS.length];
        const val = askTone ? `${cand[1]} (${cand[5]})` : cand[2];
        if (!used.has(val)) {
          used.add(val);
          distractors.push(val);
        }
      }
      const choices = [answer, ...distractors];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      return {
        key: `cam-${idx}-${word}`,
        word,
        reading,
        meaning,
        lang,
        emoji,
        toneNote,
        askTone,
        answer,
        choices,
        tier,
      };
    },
  });

  let activeCamIdx = 0;
  let camPicked = null;
  const camStepperHost = E("div");
  const camPromptEl = E("div", { class: "cam-quest-prompt" });
  const camChoicesEl = E("div", { class: "cam-choices" });
  const camStatusEl = E("span", { class: "muted", style: "font-size:12.5px;font-weight:700" });

  const camSummary = E("p", { class: "stem-idea-summary" });
  const camFormula = E("div", { class: "stem-idea-formula" });
  const camNote = E("p", { class: "stem-idea-note" });
  const camBody = E("div", { class: "play-bigger-idea-body" }, [
    camSummary,
    camFormula,
    camNote,
  ]);
  const camDetails = E("details", { class: "play-bigger-idea" }, [
    E("summary", { text: "💡 Bigger Idea · How OCR Reads Radicals & Letters (7–12 / HS)" }),
    camBody,
  ]);

  function speakCamCard(ex) {
    B.stop();
    if (ex.lang === "zh") {
      B.speakSequence([
        { text: ex.word, lang: "zh-CN" },
        { text: ex.word, lang: "zh-HK" },
      ]);
    } else if (ex.lang === "fr") {
      B.speak(ex.word, "fr-CA");
    } else {
      B.speak(ex.word, "en-CA");
    }
  }

  function loadSampleCardIntoPhoto(ex) {
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#0f6e56";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.fillStyle = "#111827";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 92px sans-serif";
    ctx.fillText(ex.word, canvas.width / 2, 112);
    ctx.fillStyle = "#4b5563";
    ctx.font = "600 26px sans-serif";
    ctx.fillText(`${ex.reading} · ${ex.toneNote}`, canvas.width / 2, 194);
    canvas.toBlob((blob) => {
      if (!blob) return;
      setPhoto(blob);
      text.value = ex.word;
      mode.value = ex.lang === "zh" ? "chi_sim+chi_tra+eng" : "eng";
      translate();
      B.status(`Sample card "${ex.word}" loaded! Tap Read picture or inspect the translation.`);
    }, "image/png");
  }

  function renderCamQuest() {
    const ex = camBank.get(activeCamIdx);
    const isHan = ex.lang === "zh";
    camPromptEl.replaceChildren(
      E("span", { text: ex.emoji }),
      E("span", {
        class: "tag",
        text: ex.askTone ? "Tone Detective" : "Character Detective",
      }),
      E("strong", {
        text: ex.word,
        ...(isHan ? { "data-own-reading": "" } : {}),
      }),
      E("span", {
        class: "muted",
        style: "font-size:12px",
        text: ex.askTone ? "Match pinyin & tone" : "Match meaning",
      }),
    );
    camChoicesEl.replaceChildren(
      ...ex.choices.map((choice) => {
        const isPicked = camPicked === choice;
        const isCorrect = choice === ex.answer;
        const cls =
          "cam-choice-btn" +
          (isPicked ? (isCorrect ? " is-correct" : " is-wrong") : "");
        return E("button", {
          type: "button",
          class: cls,
          text: choice,
          ...(/\p{Script=Han}/u.test(choice) ? { "data-own-reading": "" } : {}),
          onclick: () => {
            camPicked = choice;
            if (isCorrect) {
              ExerciseKit.markSolved(CAM_STORAGE, activeCamIdx);
              camStepper?.refresh();
              camStatusEl.textContent = `★ Correct! ${ex.word} (${ex.reading}) → ${ex.meaning}`;
              speakCamCard(ex);
            } else {
              camStatusEl.textContent = `Not quite — tap 🔊 Speak or 🖼 Load card to explore "${ex.word}".`;
            }
            renderCamQuest();
          },
        });
      }),
    );
    if (!camPicked) {
      camStatusEl.textContent = `Card ${activeCamIdx + 1}/50 · ${ex.toneNote} · Solve offline or load into OCR!`;
    }
  }

  const camStepper = ExerciseKit.mountStepper(camStepperHost, {
    total: 50,
    current: 0,
    labelPrefix: "Card",
    storageKey: CAM_STORAGE,
    onSelect: (idx) => {
      activeCamIdx = idx;
      camPicked = null;
      renderCamQuest();
    },
  });

  if (window.ExplanationKit) {
    ExplanationKit.mount(
      camDetails,
      {
        summary: {
          paragraphs: [
            "On-device Optical Character Recognition (OCR) turns pixels of light and dark into crisp bounding boxes, compares stroke shapes against trained neural models, and predicts each character without sending photos to the cloud.",
            "For Chinese characters, spotting semantic radicals—like 氵 (water) in 海, 木 (wood) in 树, or 日 (sun) in 星—gives instant clues to meaning before you even check the Pinyin tone!",
          ],
          formula: "Pixels → Threshold & Deskew → Line/Char Boxes → LSTM Recognition → Dictionary Lookup",
          note: "High contrast, steady framing, and flat lighting sharply cut OCR character-error rate.",
        },
        comic: {
          pages: [
            {
              title: "Page 1 · How On-Device OCR Reads a Photo",
              panels: [
                {
                  title: "From Pixels to Recognized Text",
                  caption: "1) Binarize light vs ink → 2) Segment character strokes → 3) Match dictionary & pinyin.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="OCR pipeline from photo pixels to character recognition" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Private On-Device OCR Pipeline</text>
                    <rect x="16" y="40" width="72" height="54" rx="8" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="52" y="64" text-anchor="middle" font-size="22" font-weight="800" fill="var(--ink,#19221f)">苹果</text>
                    <text x="52" y="84" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--muted,#4e5c57)">1. Threshold</text>
                    <line x1="90" y1="67" x2="104" y2="67" stroke="var(--accent,#0f6e56)" stroke-width="2.5"/>
                    <rect x="106" y="40" width="72" height="54" rx="8" fill="var(--yellow-soft,#fdecc8)" stroke="var(--yellow,#e5a018)"/>
                    <rect x="116" y="48" width="22" height="24" fill="none" stroke="var(--coral,#dc5434)" stroke-width="1.5" stroke-dasharray="2 2"/>
                    <rect x="144" y="48" width="22" height="24" fill="none" stroke="var(--coral,#dc5434)" stroke-width="1.5" stroke-dasharray="2 2"/>
                    <text x="142" y="84" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--muted,#4e5c57)">2. Stroke Box</text>
                    <line x1="180" y1="67" x2="194" y2="67" stroke="var(--accent,#0f6e56)" stroke-width="2.5"/>
                    <rect x="196" y="40" width="68" height="54" rx="8" fill="var(--success-soft,#d4f3e0)" stroke="var(--success,#15803d)"/>
                    <text x="230" y="63" text-anchor="middle" font-size="11" font-weight="800" fill="var(--success-ink,#0f4d27)">píng guǒ</text>
                    <text x="230" y="80" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink,#19221f)">🍎 apple</text>
                    <text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--accent,#0f6e56)">100% local WASM inference — photos never leave your device!</text>
                  </svg>`,
                },
              ],
            },
            {
              title: "Page 2 · Spotting Hanzi Meaning Radicals",
              panels: [
                {
                  title: "Semantic Radicals Unlock Unfamiliar Words",
                  caption: "Most characters pair a meaning radical (left/top) with a sound hint (right).",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Hanzi semantic radicals water, wood, sun, heart" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Hanzi Radical Clues</text>
                    <rect x="18" y="34" width="116" height="42" rx="8" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="76" y="52" text-anchor="middle" font-size="12" font-weight="800" fill="var(--cat-numbers-ink,#0b4166)">氵 Water → 海 河</text>
                    <text x="76" y="68" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">sea · river</text>
                    <rect x="146" y="34" width="116" height="42" rx="8" fill="var(--success-soft,#d4f3e0)" stroke="var(--success,#15803d)"/>
                    <text x="204" y="52" text-anchor="middle" font-size="12" font-weight="800" fill="var(--success-ink,#0f4d27)">木 Tree → 树 林</text>
                    <text x="204" y="68" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">tree · woods</text>
                    <rect x="18" y="86" width="116" height="42" rx="8" fill="var(--yellow-soft,#fdecc8)" stroke="var(--yellow,#e5a018)"/>
                    <text x="76" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="var(--cat-words-ink,#662d04)">日 Sun → 星 明</text>
                    <text x="76" y="120" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">star · bright</text>
                    <rect x="146" y="86" width="116" height="42" rx="8" fill="var(--violet-soft,#ede6fe)" stroke="var(--violet,#6d28d9)"/>
                    <text x="204" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="var(--violet,#6d28d9)">口 Mouth → 吃 唱</text>
                    <text x="204" y="120" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">eat · sing</text>
                  </svg>`,
                },
              ],
            },
          ],
        },
        textbook: {
          sections: [
            {
              heading: "1. Core Intuition",
              body: "OCR treats printed text like a puzzle of shapes: first separate dark ink from the paper background, slice lines into character boxes, then run a sequence classifier to turn glyphs into Unicode text.",
            },
            {
              heading: "2. Worked Example (Pinyin Disambiguation)",
              body: "When OCR outputs Pinyin like 'shi', dozens of characters share that sound (是, 十, 石, 狮). Combining tone marks or character radicals resolves ambiguity immediately.",
              formula: "Confidence ↑ when text height ≥ 40px, contrast ≥ 7:1, and tilt < 5°",
            },
            {
              heading: "3. Offline Privacy Architecture",
              body: "Tesseract WASM cores and language traineddata live in the browser Service Worker cache, so recognition and CC-CEDICT / Big Dictionary lookup run with zero network traffic.",
            },
          ],
        },
      },
      { title: "Camera Explorer · OCR & Radicals" },
    );
  }

  const camQuestPanel = E("section", { class: "panel cam-quest-panel", "aria-label": "Character Detective" }, [
    E("div", { class: "cam-quest-top" }, [
      camStepperHost,
      camPromptEl,
      E("div", { class: "cam-quest-actions" }, [
        E("button", {
          type: "button",
          text: "🔊 Speak",
          onclick: () => speakCamCard(camBank.get(activeCamIdx)),
        }),
        E("button", {
          type: "button",
          text: "🖼 Load card",
          onclick: () => loadSampleCardIntoPhoto(camBank.get(activeCamIdx)),
        }),
      ]),
    ]),
    camChoicesEl,
    camStatusEl,
    camDetails,
  ]);

  renderCamQuest();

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
    camQuestPanel,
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
