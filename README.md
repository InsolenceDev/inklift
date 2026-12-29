# Inklift

[Open Inklift](https://insolencedev.github.io/inklift/) · [Mobile preview](docs/mobile.png) · [Licenses](licenses/)

Pull printed English out of a screenshot or photo. Crop to the part you need, correct any mistakes beside the original and download a UTF-8 text file. Everything runs in your browser.

[![Inklift reading the illustrated North Pier sailing flyer beside its editable transcript](docs/preview.png)](https://insolencedev.github.io/inklift/)

## Try the sample

1. Open the app and wait for the English reader. The sample is a drawing on a canvas. Tesseract reads the pixels each time you load it.
2. Choose **Crop** and drag around the lower part of the flyer. For the same crop by keyboard, change **Height** to `380`, then **Top** to `566`. Leave **Left** at `0` and **Width** at `880`.
3. Choose **Read crop**. Look for “Meet at the blue gate at 9 am.” The North Pier heading should be gone.
4. **Join lines** unwraps line breaks within a paragraph. **Undo join** restores them until your next edit. Fix the text, then choose **Copy** or **Download .txt**.

## Using your own image

Open, drop or paste one PNG, JPEG, WebP or BMP up to 20 MiB and 48 megapixels. Inklift scales the long edge to at most 3,000 pixels before recognition. Crop coordinates refer to this working image after rotation. Rotating keeps the current transcript until you choose **Read image** again.

Use high-contrast, upright type. The confidence score is the reader’s estimate and individual words can still be wrong. Check names, dates and amounts against the image. This edition supports printed English and plain text output. Handwriting, PDF input, complex tables and preserving the original layout are outside its scope.

## How it works

[Tesseract.js 7](https://github.com/naptha/tesseract.js) runs recognition inside a reusable web worker. The build serves [Tesseract’s WebAssembly core](https://github.com/naptha/tesseract.js-core) and [English language data](https://github.com/naptha/tessdata) from the same site. Initial loading requires the model and one compatible core build. Once loaded, that worker can read more images without a connection. Reloading or cancelling a job can require loading the engine again.

Inklift adds the image intake and sizing checks, clockwise rotation, keyboard and pointer crop controls, cancellation, transcript editing and local export. A cropped scan sends just the selected pixels to the worker. Your files and transcript stay in memory on your device. Download your changes before leaving the page.

## Local development

Use Node.js 24 or newer. Run these commands from the root of the repository.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run test:browser
npm run dev
```

The dev command builds the static site and serves it at [localhost](http://127.0.0.1:4194/inklift/). The browser suite uses installed Chrome, or Edge on Windows. Set `BROWSER_CHANNEL` to choose another Playwright channel. Pass `-- --preview` to `npm run test:browser` to refresh both screenshots.

Unit tests cover image sizing, reverse drags, Unicode counts, export names and paragraph cleanup. Browser checks exercise real OCR on two images, including a new image with networking disabled. They also verify the exported bytes, crop boundaries, cancellation, bad input, narrow displays and an automated accessibility scan.

## Credits

[MIT](LICENSE) covers Inklift’s original code and North Pier artwork. Tesseract.js, its core and Tesseract’s English model use Apache 2.0. [Lucide](https://lucide.dev/) provides icons. Space Grotesk and IBM Plex Mono are served locally under the SIL Open Font License. See [the notices](licenses/) or [the published notice file](https://insolencedev.github.io/inklift/NOTICE.txt) for third-party terms.
