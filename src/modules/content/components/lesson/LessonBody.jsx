import { Suspense, lazy, useCallback, useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from '@/components/ui/button';
import Icon from '@shared/components/ui/Icon';
import LoadError from '@shared/components/ui/LoadError';
import { toast } from '@shared/components/ui/toast-utils';
import { sanitizeImageUrl, sanitizeUrl } from '@shared/utils/sanitize';
import ContentService from '../../services/content-service';
import { useLessonFile } from '../../hooks/useContent';
import { formatSize, lessonKind, lessonLabel, siteName, toExternalEmbed } from '../../utils/lessons';
import LessonVideo from './LessonVideo';

const PdfReader = lazy(() => import('./PdfReader'));

const Waiting = () => (
    <div role="status" aria-label="Loading the lesson" className="aspect-video w-full animate-pulse rounded-lg bg-stone-200 motion-reduce:animate-none" />
);

/* A file or link that opens outside the lesson page. */
const OutsideCard = ({ icon, title, detail, note, children }) => (
    <div className="rounded-lg border border-border bg-white p-5 sm:p-7">
        <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent text-2xl text-primary">
                <Icon name={icon} />
            </span>
            <div className="min-w-0">
                <p className="font-semibold text-foreground [overflow-wrap:anywhere]">{title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
            </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">{children}</div>
        {note && <p className="mt-4 text-sm text-muted-foreground">{note}</p>}
    </div>
);

OutsideCard.propTypes = {
    icon: PropTypes.string.isRequired,
    title: PropTypes.node.isRequired,
    detail: PropTypes.node,
    note: PropTypes.node,
    children: PropTypes.node,
};

/**
 * Shows one lesson: video, PDF, picture, Word or PowerPoint file, or a link.
 * onProgress(percentage, seconds) is only passed for mentees.
 */
const LessonBody = ({ moduleId, item, learner, onProgress, onFinished }) => {
    const [failed, setFailed] = useState(false);
    const kind = lessonKind(item);
    const url = sanitizeUrl(item.file_url);
    const done = item.progress?.status === 'completed';
    const { data: fileUrl, isError, refetch } = useLessonFile(moduleId, item.id, kind === 'pdf' && !failed);

    const download = useCallback(async () => {
        // Opened before the request, or the browser would block it as a pop-up.
        const external = !/\/media\//.test(item.file_url || '');
        const tab = external ? window.open('', '_blank') : null;
        if (tab) tab.opener = null;
        try {
            const response = await ContentService.getItemFile(moduleId, item.id, true);
            if (tab) tab.location.href = response.data.url;
            else window.location.assign(response.data.url);
            onProgress?.(50, 0);
        } catch (error) {
            tab?.close();
            toast.error(error?.message || 'Could not download the file.');
        }
    }, [moduleId, item.id, item.file_url, onProgress]);

    const onRead = useCallback(
        (page, total) => onProgress?.(Math.min(Math.round((page / total) * 100), 95), 0),
        [onProgress],
    );
    const onReaderError = useCallback((error) => {
        console.error('Could not open the PDF', error);
        setFailed(true);
    }, []);

    if (!url) {
        return <OutsideCard icon="error" title="This lesson has no file yet" detail="The mentor still has to add it." />;
    }

    const fileCard = (problem) => (
        <OutsideCard
            icon={kind === 'video' ? 'play_circle' : 'description'}
            title={item.title}
            detail={problem || [lessonLabel(item), formatSize(item.file_size)].filter(Boolean).join(', ')}
            note={learner && !done ? 'Read it on your device, then come back and mark this lesson as done.' : null}
        >
            <Button size="lg" onClick={download}><Icon name="download" /> Download</Button>
        </OutsideCard>
    );

    if (failed) {
        return fileCard(kind === 'video'
            ? 'This video cannot be played in your browser. Download it to watch it.'
            : 'This file cannot be shown here. Download it to read it.');
    }
    if (kind === 'embed') {
        return (
            <iframe
                src={toExternalEmbed(item.file_url)}
                title={item.title}
                className="block aspect-video max-h-[70dvh] w-full rounded-lg bg-black"
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
            />
        );
    }
    if (kind === 'video') {
        return (
            <LessonVideo
                src={url}
                poster={sanitizeImageUrl(item.thumbnail_url)}
                title={item.title}
                startAt={done ? 0 : item.progress?.seconds}
                onProgress={onProgress}
                onEnded={onFinished}
                onError={() => setFailed(true)}
            />
        );
    }
    if (kind === 'pdf') {
        if (isError) return <LoadError title="The document could not be loaded." onRetry={refetch} />;
        if (!fileUrl) return <Waiting />;
        return (
            <Suspense fallback={<Waiting />}>
                <PdfReader
                    url={fileUrl}
                    title={item.title}
                    startShare={done ? 0 : (item.progress?.percentage || 0) / 100}
                    onRead={onProgress ? onRead : undefined}
                    onDownload={download}
                    onError={onReaderError}
                />
            </Suspense>
        );
    }
    if (kind === 'image') {
        return <img src={url} alt={item.title} className="mx-auto max-h-[80dvh] rounded-lg" onError={() => setFailed(true)} />;
    }
    if (kind === 'office') return fileCard();
    return (
        <OutsideCard
            icon="language"
            title={item.title}
            detail={siteName(url)}
            note={learner && !done ? 'It opens in a new tab. Come back here when you have read it and mark this lesson as done.' : 'It opens in a new tab.'}
        >
            <Button size="lg" asChild>
                <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => onProgress?.(50, 0)}>
                    <Icon name="open_in_new" /> Open article
                </a>
            </Button>
        </OutsideCard>
    );
};

LessonBody.propTypes = {
    moduleId: PropTypes.string.isRequired,
    item: PropTypes.object.isRequired,
    learner: PropTypes.bool,
    onProgress: PropTypes.func,
    onFinished: PropTypes.func,
};

export default LessonBody;
