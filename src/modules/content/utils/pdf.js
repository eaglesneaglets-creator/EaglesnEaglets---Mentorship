/**
 * pdf.js, loaded only when a PDF is opened (import this file lazily).
 * The legacy build is used because many mentees are on older phones.
 * The version is fixed for the same reason: 5.6.83 to 6.2.107 have a known
 * vulnerability (GHSA-hq66-cqwq-w95j), and the fixed 6.x needs iOS 18.
 */
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import PdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker';

// Decoders and fonts that some PDFs need (scans, unembedded fonts). See pdfAssets() in vite.config.js.
const ASSETS = `${window.location.origin}${import.meta.env.BASE_URL}pdfjs/`;

export const { TextLayer } = pdfjs;

/** Open a PDF. `source` is { url } or { data }. Call close() when done. */
export const openPdf = (source) => {
    const port = new PdfWorker();
    const task = pdfjs.getDocument({
        ...source,
        worker: new pdfjs.PDFWorker({ port }),
        wasmUrl: `${ASSETS}wasm/`,
        cMapUrl: `${ASSETS}cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${ASSETS}standard_fonts/`,
        isEvalSupported: false,
    });
    return {
        ready: task.promise,
        close: () => task.destroy().catch(() => {}).finally(() => port.terminate()),
    };
};

/** Draw one page on a new canvas, `width` CSS pixels wide. */
export const drawPage = (page, width, density = 1) => {
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });
    // iPhones refuse canvases above about 16 million pixels.
    const sharpness = Math.min(density, Math.sqrt(16e6 / (viewport.width * viewport.height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width * sharpness);
    canvas.height = Math.floor(viewport.height * sharpness);
    const task = page.render({
        canvas,
        viewport,
        transform: sharpness === 1 ? null : [sharpness, 0, 0, sharpness, 0, 0],
    });
    return { canvas, viewport, task };
};
