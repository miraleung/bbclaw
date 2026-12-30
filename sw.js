/* Same-origin assets only. Translation requests and photos are never cached here. */
const CACHE = "baby-apps-v24";
const CORE = [
  "./",
  "./assets/catalog.js",
  "./play/experiments.js",
  "./play/matrix.js",
  "./play/cs-engines.js",
  "./play/stem-humanities-engines.js",
  "./play/mastery-labs.js",
  "./play/routes.js",
  "./play/pixels.js",
  "./play/rasterizer.js",
  "./play/camera-model.js",
  "./play/evidence.js",
  "./play/machines.js",
  "./play/solids.js",
  "./play/waves.js",
  "./play/workshop.js",
  "./play/points.js",
  "./play/beam.js",
  "./play/counterexamples.js",
  "./play/memory-lab.js",
  "./play/virtual-memory.js",
  "./play/journal.js",
  "./play/arguments.js",
  "./play/writing-project.js",
  "./play/science-projects.js",
  "./play/app.js",
  "./play/study-paths.js",
  "./play/hands.js",
  "./play/character-shelf.js",
  "./play/hanzi/index.json",
  "./play/word-dictionary.js",
  "./play/mandarin.js",
  "./play/transfer.js",
  "./play/network-flow.js",
  "./play/interleavings.js",
  "./play/mesh.js",
  "./play/model-selection.js",
  "./play/logic-workbench.js",
  "./play/nodal-circuits.js",
  "./play/fair-tests.js",
  "./play/dossier.js",
  "./play/budget.js",
  "./play/body-court.js",
  "./play/physiology.js",
  "./assets/pinyin-guide.js",
  "./assets/mandarin/words.json",
  "./play/labs.js",
  "./play/strokes.json",
  "./play/index.html",
  "./play/style.css",
  "./baby_reader/app.js",
  "./baby_reader/index.html",
  "./baby_reader/style.css",
  "./assets/books/classics.js",
  "./assets/books/tales.js",
  "./assets/books/fables.js",
  "./assets/books/adventures.js",
  "./assets/books/library.js",
  "./assets/vendor/emoji/noto-color-emoji.woff2",
  "./index.html",
  "./baby_differential_equations/app.js",
  "./baby_differential_equations/index.html",
  "./baby_long_division/app.js",
  "./baby_long_division/index.html",
  "./baby_high_school_math/app.js",
  "./baby_high_school_math/index.html",
  "./baby_programming/app.js",
  "./baby_programming/engine.js",
  "./baby_programming/projects.js",
  "./baby_programming/index.html",
  "./baby_programming/style.css",
  "./baby_calculus/app.js",
  "./baby_calculus/index.html",
  "./baby_multivariable/app.js",
  "./baby_multivariable/index.html",
  "./baby_geometry/app.js",
  "./baby_geometry/index.html",
  "./baby_linear_algebra/app.js",
  "./baby_linear_algebra/index.html",
  "./baby_statistics/app.js",
  "./baby_statistics/index.html",
  "./baby_algebra/app.js",
  "./baby_algebra/index.html",
  "./baby_fractions/app.js",
  "./baby_fractions/index.html",
  "./baby_camera/app.js",
  "./baby_camera/index.html",
  "./baby_camera/style.css",
  "./baby_logic/app.js",
  "./baby_logic/index.html",
  "./baby_combinatorics/app.js",
  "./baby_combinatorics/index.html",
  "./baby_music/app.js",
  "./baby_music/index.html",
  "./baby_music/style.css",
  "./baby_physics/app.js",
  "./baby_physics/index.html",
  "./baby_editor/app.js",
  "./baby_editor/index.html",
  "./baby_editor/style.css",
  "./baby_differentials/app.js",
  "./baby_differentials/index.html",
  "./baby_math/app.js",
  "./baby_math/index.html",
  "./baby_math/style.css",
  "./baby_translate/app.js",
  "./baby_translate/index.html",
  "./baby_complex_numbers/app.js",
  "./baby_complex_numbers/index.html",
  "./baby_quantum/app.js",
  "./baby_quantum/index.html",
  "./baby_vectors/app.js",
  "./baby_vectors/index.html",
  "./baby_emoji/app.js",
  "./baby_emoji/index.html",
  "./baby_pictogram/app.js",
  "./baby_pictogram/index.html",
  "./assets/lesson-kit.js",
  "./assets/picture-app.js",
  "./assets/home.js",
  "./assets/dictionary.js",
  "./assets/app.js",
  "./assets/translation.js",
  "./assets/lessons.css",
  "./assets/style.css",
  "./assets/vocabulary.js",
  "./assets/vendor/pinyin-pro.js",
];
self.addEventListener("install", (event) => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(CORE);
    for(let start=0;start<100;start+=10)await cache.addAll(Array.from({length:10},(_,n)=>"./play/hanzi/"+(start+n)+".json"));
    const response=await fetch("./assets/books/images.json");
    if(!response.ok)throw Error("Book illustration index unavailable");
    const paths=await response.json();
    for(let i=0;i<paths.length;i+=20)await cache.addAll(paths.slice(i,i+20).map(p=>"./assets/books/"+p));
  })());
  self.skipWaiting();
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("baby-apps-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin)
    return;
  const root = new URL("./", self.location.href).pathname;
  if (
    !url.pathname.startsWith(root) ||
    !(
      /\.(?:js|css|html|gz|json|webp|svg|woff2)$/.test(url.pathname) ||
      url.pathname.endsWith("/")
    )
  )
    return;
  event.respondWith(
    caches.match(event.request, {ignoreSearch:url.pathname.endsWith("/play/index.html")}).then(
      (cached) =>
        cached ||
        fetch(event.request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches
                .open(CACHE)
                .then((cache) => cache.put(event.request, copy)),
            );
          }
          return response;
        }),
    ),
  );
});
