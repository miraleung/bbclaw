function wordDictionary(E, B) {
  let rows,
    results = [],
    page = 0;
  const dialog = E("dialog", {
    class: "chapter-picker mandarin-dictionary",
    "aria-label": "汉语词典",
  });
  const input = E("input", {
    type: "search",
    placeholder: "输入汉字、拼音或英语",
    "aria-label": "查词",
    oninput: lookup,
  });
  const list = E("section", { class: "dictionary-results" }),
    status = E("span", { role: "status" });
  const prev = E("button", { text: "上一页", onclick: () => render(page - 1) }),
    next = E("button", { text: "下一页", onclick: () => render(page + 1) });
  const fold = (s) =>
    s
      .toLowerCase()
      .replaceAll("u:", "ü")
      .replaceAll("v", "ü")
      .replaceAll("ü", "v")
      .normalize("NFD")
      .replace(/u\u0308/g, "v")
      .replace(/[\u0300-\u036f\s]/g, "");
  function lookup() {
    const q = input.value.trim().toLowerCase(),
      py = fold(q);
    if (!q || !rows) {
      results = [];
      render(0);
      return;
    }
    const exact = [],
      more = [];
    for (const entry of rows) {
      const [simple, trad, , meaning, sound] = entry;
      if (
        simple === q ||
        trad === q ||
        sound === py ||
        meaning.toLowerCase() === q
      )
        exact.push(entry);
      else if (
        simple.includes(q) ||
        trad.includes(q) ||
        sound.startsWith(py) ||
        meaning.toLowerCase().includes(q)
      )
        more.push(entry);
    }
    results = exact.concat(more);
    render(0);
  }
  function render(n) {
    page = n;
    list.replaceChildren();
    for (const [simple, trad, sound, meaning] of results.slice(
      n * 3,
      n * 3 + 3,
    )) {
      const term = E("strong", {
        text: simple + (simple === trad ? "" : " · " + trad),
        "data-own-reading": "",
      });
      list.append(
        E("article", {}, [
          E(
            "button",
            {
              "aria-label": "读 " + simple,
              onclick: () => {
                B.stop();
                B.speak(simple, B.voiceLang("zh"));
              },
            },
            [term, E("small", { class: "pinyin", text: sound })],
          ),
          E("p", { text: meaning, "data-own-reading": "" }),
        ]),
      );
    }
    status.textContent = !input.value.trim()
      ? "输入词语开始查找"
      : results.length
        ? n + 1 + " / " + Math.ceil(results.length / 3)
        : "没有找到";
    prev.disabled = n === 0;
    next.disabled = (n + 1) * 3 >= results.length;
  }
  dialog.append(
    E("div", { class: "controls" }, [
      input,
      E("button", { text: "关闭", onclick: () => dialog.close() }),
    ]),
    list,
    E("div", { class: "controls center" }, [prev, status, next]),
    E("small", { text: "CC-CEDICT · MDBG · CC BY-SA 4.0" }),
  );
  document.body.append(dialog);
  return E("button", {
    text: "查词",
    onclick: async () => {
      dialog.showModal();
      if (!rows) {
        status.textContent = "正在打开词典…";
        try {
          const res = await fetch("../assets/mandarin/words.json");
          if (!res.ok) throw Error();
          rows = (await res.json()).map((r) => [...r, fold(r[2])]);
        } catch {
          status.textContent = "词典未载入，请关闭后再试。";
          return;
        }
      }
      lookup();
      input.focus();
    },
  });
}
