// Display-only annotations keep story offsets, editor selection and spoken text
// independent of the pronunciation guide.
(() => {
  const key = "showPinyin";
  const root = document.documentElement;
  const enabled = () => root.dataset.pinyin !== "off";
  const han = /\p{Script=Han}/u;
  const runs = /\p{Script=Han}+/gu;
  const ignore =
    "script,style,svg,textarea,input,select,option,[contenteditable],.editor-mirror,.pinyin,[data-own-reading]";
  function reading(text) {
    return (text.match(runs) || [])
      .map((part) => pinyinPro.pinyin(part))
      .join(" · ");
  }
  function decorate(node) {
    if (!(node instanceof HTMLElement) || node.closest(ignore)) return;
    const chinese = [...node.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.data)
      .join("");
    if (han.test(chinese)) node.dataset.reading = reading(chinese);
    else delete node.dataset.reading;
  }
  function scan(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      decorate(node.parentElement);
      return;
    }
    if (!(node instanceof HTMLElement) || node.closest(ignore)) return;
    decorate(node);
    for (const child of node.children) scan(child);
  }
  function set(on) {
    root.dataset.pinyin = on ? "on" : "off";
    document
      .querySelectorAll("[data-pinyin-toggle]")
      .forEach((b) => b.setAttribute("aria-pressed", String(on)));
  }
  function toggle() {
    set(!enabled());
    BabyApps.save(key, enabled());
  }
  function control() {
    return BabyApps.el("button", {
      type: "button",
      "data-pinyin-toggle": "",
      "aria-pressed": String(enabled()),
      text: "拼音 · Pinyin",
      onclick: toggle,
    });
  }
  set(BabyApps.load(key, true));
  document.addEventListener("DOMContentLoaded", () => {
    const dialog = document.querySelector(".settings-dialog");
    if (dialog) dialog.querySelector(".section-heading").after(control());
    scan(document.body);
    new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") decorate(r.target.parentElement);
        else if (r.target instanceof HTMLElement && !r.target.closest(ignore)) {
          decorate(r.target);
          for (const n of r.addedNodes)
            if (n.nodeType === Node.ELEMENT_NODE) scan(n);
        }
      }
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
  window.addEventListener("pageshow", () => set(BabyApps.load(key, true)));
  window.addEventListener("storage", (e) => {
    if (e.key === "babyApps_" + key) set(BabyApps.load(key, true));
  });
  window.PinyinGuide = { control, reading };
})();
