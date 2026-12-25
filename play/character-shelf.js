// The index position identifies the 100-character local stroke pack.
function characterShelf(E, selectCharacter, initialWord = "") {
  let library,
    matches = [],
    page = 0,
    request = 0;
  const shelf = E("dialog", {
    class: "chapter-picker",
    "aria-label": "万字字库",
  });
  const grid = E("div", { class: "character-grid" }),
    status = E("span", { role: "status" });
  const input = E("input", {
    type: "search",
    placeholder: "输入汉字或拼音",
    "aria-label": "查找汉字",
    oninput: filter,
  });
  input.value = initialWord;
  const prev = E("button", { text: "上一页", onclick: () => paint(page - 1) });
  const next = E("button", { text: "下一页", onclick: () => paint(page + 1) });
  function filter() {
    if (!library) return;
    const query = input.value.trim().toLowerCase();
    const han = /\p{Script=Han}/u.test(query);
    const sound = query.replace(/[1-5]$/, "");
    matches = query
      ? library.filter((item) =>
          han
            ? query.includes(item.ch)
            : item.sound === sound || item.plain === sound,
        )
      : library;
    paint(0);
  }
  function paint(n) {
    page = n;
    grid.replaceChildren(
      ...matches.slice(n * 18, n * 18 + 18).map((item) =>
        E("button", {
          text: item.ch,
          "aria-label": item.ch,
          lang: "zh-CN",
          onclick: async () => {
            const ticket = ++request;
            try {
              const response = await fetch(
                "hanzi/" + Math.floor(item.index / 100) + ".json",
              );
              if (!response.ok) throw Error();
              const model = (await response.json())[item.ch];
              if (ticket !== request || !shelf.open) return;
              selectCharacter(item.ch, model);
              shelf.close();
            } catch {
              if (ticket === request)
                status.textContent = "字形未载入，请再试一次。";
            }
          },
        }),
      ),
    );
    status.textContent = matches.length
      ? n + 1 + " / " + Math.ceil(matches.length / 18)
      : "没有找到";
    prev.disabled = !n;
    next.disabled = (n + 1) * 18 >= matches.length;
  }
  shelf.onclose = () => request++;
  shelf.append(
    E("div", { class: "controls" }, [
      input,
      E("button", { text: "关闭", onclick: () => shelf.close() }),
    ]),
    grid,
    E("div", { class: "controls center" }, [prev, status, next]),
  );
  document.body.append(shelf);
  return E("button", {
    text: "万字字库",
    onclick: async () => {
      shelf.showModal();
      if (!library) {
        status.textContent = "正在打开字库…";
        try {
          const res = await fetch("hanzi/index.json");
          if (!res.ok) throw Error();
          library = [...(await res.json())].map((ch, index) => {
            const sound = BabyVocabulary.pinyin(ch);
            return {
              ch,
              index,
              sound,
              plain: sound.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
            };
          });
        } catch {
          status.textContent = "字库未载入，请关闭后再试。";
          return;
        }
      }
      filter();
    },
  });
}
