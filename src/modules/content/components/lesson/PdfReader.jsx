import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from '@/components/ui/button';
import Icon from '@shared/components/ui/Icon';
import { TextLayer, drawPage, openPdf } from '../../utils/pdf';

const ZOOMS = [0.75, 1, 1.25, 1.5, 2, 3];
const MAX_WIDTH = 880; // comfortable line length on wide screens
const isCancelled = (error) => /Cancel|Abort/i.test(error?.name || '');

/* One page. Drawn only while it is near the screen, so long files stay light. */
const PdfPage = ({ doc, number, width, ratio, near, onRatio }) => {
    const pictureRef = useRef(null);
    const textRef = useRef(null);

    useEffect(() => {
        const picture = pictureRef.current;
        const text = textRef.current;
        if (!near) {
            picture.replaceChildren();
            text.replaceChildren();
            return undefined;
        }
        let stopped = false;
        let drawing;
        let layer;
        (async () => {
            const page = await doc.getPage(number);
            if (stopped) return;
            const { canvas, viewport, task } = drawPage(page, width, Math.min(window.devicePixelRatio || 1, 2));
            drawing = task;
            onRatio(number, viewport.height / viewport.width);
            await task.promise;
            if (stopped) return;
            canvas.style.cssText = 'display:block;width:100%;height:100%';
            picture.replaceChildren(canvas);
            // Invisible text on top, for selecting, searching and screen readers.
            text.replaceChildren();
            text.style.setProperty('--total-scale-factor', viewport.scale);
            layer = new TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport });
            await layer.render();
        })().catch((error) => {
            if (!stopped && !isCancelled(error)) console.error('Could not draw the page', error);
        });
        return () => {
            stopped = true;
            drawing?.cancel();
            layer?.cancel();
        };
    }, [doc, number, width, near, onRatio]);

    return (
        <div
            data-page={number}
            role="group"
            aria-label={`Page ${number}`}
            className="relative mx-auto mb-3 scroll-mt-14 bg-white shadow-sm ring-1 ring-stone-200"
            style={{ width, height: width * ratio }}
        >
            <div ref={pictureRef} className="absolute inset-0" />
            <div ref={textRef} className="pdf-text" />
        </div>
    );
};

PdfPage.propTypes = {
    doc: PropTypes.object.isRequired,
    number: PropTypes.number.isRequired,
    width: PropTypes.number.isRequired,
    ratio: PropTypes.number.isRequired,
    near: PropTypes.bool.isRequired,
    onRatio: PropTypes.func.isRequired,
};

/**
 * Reads a PDF inside the page, on phones too. Pages scroll with the lesson.
 * onRead(page, total) fires when a page has been on screen for a moment.
 */
const PdfReader = ({ url, title, startShare = 0, onRead, onDownload, onError }) => {
    const rootRef = useRef(null);
    const barRef = useRef(null);
    const pagesRef = useRef(null);
    const anchor = useRef(null); // keeps the same spot in view when zooming
    const [doc, setDoc] = useState(null);
    const [fit, setFit] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [ratios, setRatios] = useState({});
    const [firstRatio, setFirstRatio] = useState(1.414);
    const [view, setView] = useState({ page: 1, from: 1, to: 2 });
    const [fullscreen, setFullscreen] = useState(false);

    const total = doc?.numPages || 0;
    const width = Math.round(fit * zoom);
    const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

    useEffect(() => {
        const file = openPdf({ url });
        let closed = false;
        file.ready.then(async (opened) => {
            const box = (await opened.getPage(1)).getViewport({ scale: 1 });
            if (closed) return;
            setFirstRatio(box.height / box.width);
            setDoc(opened);
        }).catch((error) => { if (!closed) onError?.(error); });
        return () => { closed = true; file.close(); };
    }, [url, onError]);

    useEffect(() => {
        const measure = () => {
            const room = pagesRef.current?.clientWidth || 0;
            if (room) setFit(Math.min(room, MAX_WIDTH));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(pagesRef.current);
        return () => observer.disconnect();
    }, []);

    /* Which pages are on or near the screen, whatever element scrolls. */
    const look = useCallback(() => {
        const pages = pagesRef.current?.querySelectorAll('[data-page]') || [];
        if (!pages.length) return;
        const screen = window.innerHeight;
        const line = (barRef.current?.getBoundingClientRect().bottom || 0) + screen * 0.3;
        let page = 1;
        let from = 0;
        let to = 0;
        pages.forEach((element, index) => {
            const box = element.getBoundingClientRect();
            if (box.top <= line) page = index + 1;
            if (box.bottom > -screen && box.top < screen * 2) {
                from ||= index + 1;
                to = index + 1;
            }
        });
        // A short last page never reaches the line.
        if (pages[pages.length - 1].getBoundingClientRect().bottom <= screen) page = pages.length;
        setView((old) => (old.page === page && old.from === from && old.to === to ? old : { page, from, to }));
    }, []);

    useEffect(() => {
        if (!doc) return undefined;
        let frame = 0;
        const onScroll = () => { frame ||= requestAnimationFrame(() => { frame = 0; look(); }); };
        onScroll();
        document.addEventListener('scroll', onScroll, { capture: true, passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener('scroll', onScroll, { capture: true });
            window.removeEventListener('resize', onScroll);
        };
    }, [doc, look, width, ratios]);

    const pageElement = (number) => pagesRef.current?.querySelector(`[data-page="${number}"]`);
    const goTo = (number) => pageElement(Math.min(Math.max(number, 1), total))?.scrollIntoView({ block: 'start' });

    // Open at the page the mentee had reached.
    const opened = useRef(false);
    useLayoutEffect(() => {
        if (!doc || !fit || opened.current) return;
        opened.current = true;
        const page = Math.round(startShare * doc.numPages);
        if (page > 1) pageElement(page)?.scrollIntoView({ block: 'start' });
    }, [doc, fit, startShare]);

    const changeZoom = (step) => {
        const box = pageElement(view.page)?.getBoundingClientRect();
        if (box) anchor.current = { page: view.page, share: -box.top / box.height };
        setZoom((old) => ZOOMS[Math.min(Math.max(ZOOMS.indexOf(old) + step, 0), ZOOMS.length - 1)]);
    };
    useLayoutEffect(() => {
        const kept = anchor.current;
        anchor.current = null;
        const element = kept && pagesRef.current?.querySelector(`[data-page="${kept.page}"]`);
        if (!element) return;
        const box = element.getBoundingClientRect();
        let scroller = element.parentElement;
        while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) {
            scroller = scroller.parentElement;
        }
        scroller?.scrollBy(0, box.top + kept.share * box.height);
    }, [zoom]);

    useEffect(() => {
        if (!doc || !onRead) return undefined;
        const timer = setTimeout(() => onRead(view.page, doc.numPages), 1500);
        return () => clearTimeout(timer);
    }, [doc, view.page, onRead]);

    useEffect(() => {
        const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
        document.addEventListener('fullscreenchange', onChange);
        return () => document.removeEventListener('fullscreenchange', onChange);
    }, []);
    const toggleFullscreen = () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else rootRef.current.requestFullscreen().catch(() => {});
    };

    const onRatio = useCallback((number, ratio) => {
        setRatios((old) => (Math.abs((old[number] || 0) - ratio) < 0.001 ? old : { ...old, [number]: ratio }));
    }, []);

    const tool = (label, icon, onClick, disabled, className = '') => (
        <Button type="button" variant="ghost" size="icon-lg" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={className}>
            <Icon name={icon} />
        </Button>
    );

    return (
        <section ref={rootRef} aria-label={title} className={fullscreen ? 'overflow-auto bg-stone-100' : ''}>
            <div
                ref={barRef}
                className="sticky top-0 z-20 mb-3 flex items-center gap-1 rounded-lg border border-border bg-white/95 px-1 backdrop-blur"
            >
                {tool('Previous page', 'arrow_upward', () => goTo(view.page - 1), !doc || view.page <= 1)}
                {tool('Next page', 'arrow_downward', () => goTo(view.page + 1), !doc || view.page >= total)}
                <p aria-live="polite" className="px-2 text-sm tabular-nums text-muted-foreground">
                    {doc ? <>Page <span className="font-semibold text-foreground">{view.page}</span> of {total}</> : 'Opening…'}
                </p>
                <div className="ml-auto flex items-center">
                    {tool('Zoom out', 'remove', () => changeZoom(-1), !doc || zoom === ZOOMS[0])}
                    <span className="hidden w-12 text-center text-sm tabular-nums text-muted-foreground sm:block">{Math.round(zoom * 100)}%</span>
                    {tool('Zoom in', 'add', () => changeZoom(1), !doc || zoom === ZOOMS[ZOOMS.length - 1])}
                    {canFullscreen && tool(fullscreen ? 'Leave full screen' : 'Full screen', fullscreen ? 'fullscreen_exit' : 'fullscreen', toggleFullscreen, !doc)}
                    {onDownload && tool('Download', 'download', onDownload, false)}
                </div>
            </div>

            <div ref={pagesRef} className={`overflow-x-auto overflow-y-hidden pb-1 ${fullscreen ? 'px-4' : ''}`}>
                {doc && fit > 0 ? (
                    Array.from({ length: total }, (_, index) => (
                        <PdfPage
                            key={index}
                            doc={doc}
                            number={index + 1}
                            width={width}
                            ratio={ratios[index + 1] || firstRatio}
                            near={index + 1 >= view.from && index + 1 <= view.to}
                            onRatio={onRatio}
                        />
                    ))
                ) : (
                    <div
                        className="mx-auto animate-pulse bg-white ring-1 ring-stone-200 motion-reduce:animate-none"
                        style={{ maxWidth: MAX_WIDTH, aspectRatio: '1 / 1.414' }}
                    />
                )}
            </div>
        </section>
    );
};

PdfReader.propTypes = {
    url: PropTypes.string.isRequired,
    title: PropTypes.string,
    /** How much was read before, 0 to 1. */
    startShare: PropTypes.number,
    onRead: PropTypes.func,
    onDownload: PropTypes.func,
    onError: PropTypes.func,
};

export default PdfReader;
