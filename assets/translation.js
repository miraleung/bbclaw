/* Exact vocabulary translations first. Online requests happen only after a button tap. */
window.BabyTranslate = (() => {
  const V = BabyVocabulary;
  function offline(text, source = "auto") {
    const found = V.lookup(text),
      pinyin = found.length ? [] : V.lookupPinyin(text);
    const matches = found.length ? found : pinyin;
    if (!matches.length) return null;
    const word =
      matches.find(
        (w) =>
          source === "auto" || V.normalize(w[source]) === V.normalize(text),
      ) || matches[0];
    return {
      en: word.en,
      fr: word.fr,
      zh: word.zh,
      source:
        source === "auto"
          ? pinyin.length
            ? "zh"
            : V.detect(text, "en")
          : source,
      kind: "offline",
      original: text,
      emoji: word.emoji,
    };
  }
  async function online(text, source, signal) {
    if (typeof navigator !== "undefined" && navigator.onLine === false)
      throw Error(
        "You are offline. Online translation is unavailable until you reconnect.",
      );
    if (new TextEncoder().encode(text).length > 500)
      throw Error("Try a shorter phrase (under 500 bytes).");
    const result = { source, kind: "online", original: text, [source]: text };
    const decode = (value) => {
      const area = document.createElement("textarea");
      area.innerHTML = value;
      return area.value;
    };
    await Promise.all(
      ["en", "fr", "zh"]
        .filter((l) => l !== source)
        .map(async (target) => {
          const params = new URLSearchParams({
            q: text,
            langpair: source + "|" + target,
          });
          let response;
          try {
            response = await fetch(
              "https://api.mymemory.translated.net/get?" + params,
              { signal },
            );
          } catch (error) {
            if (error?.name === "AbortError") throw error;
            throw Error(
              "Could not reach the online translator. Check your connection and try again.",
            );
          }
          if (!response.ok)
            throw Error(
              "The online translator is unavailable. Try again later.",
            );
          const data = await response.json();
          if (
            Number(data.responseStatus) !== 200 ||
            !data.responseData?.translatedText
          )
            throw Error(
              "The online service could not translate this text. Its daily limit may have been reached.",
            );
          result[target] = decode(data.responseData.translatedText);
        }),
    );
    return result;
  }
  function save(result) {
    const history = BabyApps.load("translationHistory", []);
    BabyApps.save(
      "translationHistory",
      [
        { ...result, time: Date.now() },
        ...history.filter((r) => r.original !== result.original),
      ].slice(0, 50),
    );
  }
  return { offline, online, save };
})();
