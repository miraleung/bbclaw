# Local runtime dependencies

These files are committed so that browser apps do not need a CDN.

- `pinyin-pro.js`: pinyin-pro 3.29.5, from its npm distribution (`dist/index.js`). MIT license in `pinyin-pro.LICENSE`. https://github.com/zh-lx/pinyin-pro
- `ocr/tesseract.min.js`, `ocr/worker.min.js`: Tesseract.js 7.0.0. Apache-2.0 license in `ocr/LICENSE.md`; bundled notices in the adjacent `LICENSE.txt` files. https://github.com/naptha/tesseract.js
- `ocr/core/*.wasm.js`: tesseract.js-core 7.0.0. The WebAssembly is embedded in these JavaScript distributions; standalone `.wasm` files are not needed. Apache-2.0 in `ocr/core/LICENSE`. https://github.com/naptha/tesseract.js-core
- `ocr/lang/*.traineddata.gz`: English, simplified Chinese, traditional Chinese fast recognition data, from https://tessdata.projectnaptha.com/4.0.0_fast/ . Apache-2.0 license: `ocr/lang/LICENSE`. Upstream: https://github.com/tesseract-ocr/tessdata_fast
