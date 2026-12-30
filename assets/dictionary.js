/* Lookup only; imported dictionary entries never enter random picture games. */
window.BabyDictionary = (() => {
  const base = new URL("./dictionary/", document.currentScript.src),
    loaded = new Map();
  async function pair(name) {
    if (!loaded.has(name))
      loaded.set(
        name,
        fetch(new URL(name + ".json", base))
          .then((r) => {
            if (!r.ok)
              throw Error(
                "Dictionary is not available offline yet. Connect once to finish downloading offline packs.",
              );
            return r.json();
          })
          .catch((error) => {
            loaded.delete(name);
            if (error instanceof TypeError) {
              throw Error(
                "Dictionary is not available offline yet. Connect once to finish downloading offline packs.",
              );
            }
            throw error;
          }),
      );
    return loaded.get(name);
  }
  async function lookup(text, source) {
    const key = text
      .toLowerCase()
      .trim()
      .replace(/[.!?。！？]+$/, "");
    return Promise.all(
      ["en", "fr", "zh"]
        .filter((lang) => lang !== source)
        .map(async (target) => {
          const data = await pair(source + "-" + target);
          return { target, entries: Object.hasOwn(data, key) ? data[key] : [] };
        }),
    );
  }
  return { lookup };
})();
