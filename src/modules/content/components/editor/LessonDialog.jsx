import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Icon from '@shared/components/ui/Icon';
import { toast } from '@shared/components/ui/toast-utils';
import { directUpload } from '@shared/utils/direct-upload';
import { useSaveLesson } from '../../hooks/useContent';
import { ACCEPTED, LIMITS_TEXT, checkFile, describeFile, titleFromName } from '../../utils/lesson-file';
import { formatSize, lessonKind, lessonLabel, toExternalEmbed } from '../../utils/lessons';

const isWebAddress = (value) => {
    try {
        return /^https?:$/.test(new URL(value).protocol);
    } catch {
        return false;
    }
};

/** Add a lesson, or edit `lesson`. Files go straight to storage while the mentor fills in the rest. */
const LessonForm = ({ moduleId, lesson, onClose }) => {
    const wasLink = !!lesson && ['link', 'embed'].includes(lessonKind(lesson));
    const [source, setSource] = useState(wasLink ? 'link' : 'file');
    const [title, setTitle] = useState(lesson?.title || '');
    const [minutes, setMinutes] = useState(lesson?.duration_minutes || '');
    const [required, setRequired] = useState(lesson?.is_required ?? true);
    const [link, setLink] = useState(wasLink ? lesson.file_url : '');
    const [picked, setPicked] = useState(null); // { name, size, type, thumbnail }
    const [progress, setProgress] = useState(null); // 0-100 while uploading
    const [uploaded, setUploaded] = useState(null);
    const [problem, setProblem] = useState('');
    const [over, setOver] = useState(false);
    const inputRef = useRef(null);
    const running = useRef(null);
    const save = useSaveLesson(moduleId);

    const uploading = progress !== null;
    useEffect(() => () => running.current?.abort(), []);
    useEffect(() => {
        if (!uploading) return undefined;
        const warn = (event) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [uploading]);

    const choose = async (chosen) => {
        if (!chosen) return;
        running.current?.abort();
        setUploaded(null);
        setProgress(null);
        setPicked(null);
        const checked = checkFile(chosen);
        setProblem(checked.problem || '');
        if (checked.problem) return;

        const run = new AbortController();
        running.current = run;
        setPicked({ name: chosen.name, size: chosen.size, type: checked.type });
        setTitle((old) => old || titleFromName(chosen.name));
        setProgress(0);
        describeFile(checked).then(({ minutes: found, thumbnail }) => {
            if (run.signal.aborted) return;
            setPicked((old) => ({ ...old, thumbnail }));
            if (found) setMinutes((old) => (old && !lesson ? old : found));
        });
        try {
            const result = await directUpload(checked.file, {
                context: checked.context, onProgress: setProgress, signal: run.signal,
            });
            if (run.signal.aborted) return;
            setUploaded({ url: result.secureUrl, bytes: result.bytes });
            setProgress(null);
        } catch (error) {
            if (run.signal.aborted) return;
            setProgress(null);
            setPicked(null);
            setProblem(`${error.message} Choose the file again to retry.`);
        }
    };

    const submit = (event) => {
        event.preventDefault();
        const data = new FormData();
        data.append('title', title.trim());
        data.append('duration_minutes', Math.max(0, Math.round(Number(minutes) || 0)));
        data.append('is_required', required);
        if (source === 'link') {
            const address = link.trim();
            if (!isWebAddress(address)) {
                setProblem('Enter the full address, starting with https://');
                return;
            }
            data.append('content_type', toExternalEmbed(address) ? 'video' : 'reading');
            data.append('file_url', address);
            data.append('file_size', 0);
        } else if (uploaded) {
            data.append('content_type', picked.type);
            data.append('file_url', uploaded.url);
            data.append('file_size', uploaded.bytes || picked.size);
            if (picked.thumbnail) data.append('thumbnail', picked.thumbnail);
            else data.append('thumbnail_url', '');
        } else if (!lesson || wasLink) {
            setProblem('Choose a file first.');
            return;
        }
        save.mutate({ itemId: lesson?.id, data }, {
            onSuccess: () => {
                toast.success(lesson ? 'Lesson saved' : 'Lesson added');
                onClose();
            },
        });
    };

    const embeds = source === 'link' && toExternalEmbed(link.trim());

    return (
        <form onSubmit={submit} className="space-y-5">
            <Tabs value={source} onValueChange={(value) => { setSource(value); setProblem(''); }}>
                <TabsList className="grid h-11 w-full grid-cols-2">
                    <TabsTrigger value="file"><Icon name="upload" /> Upload a file</TabsTrigger>
                    <TabsTrigger value="link"><Icon name="link" /> Add a link</TabsTrigger>
                </TabsList>
            </Tabs>

            {source === 'file' ? (
                <div>
                    <input
                        ref={inputRef}
                        type="file"
                        accept={ACCEPTED}
                        aria-label="Lesson file"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }}
                    />
                    {picked ? (
                        <div className="rounded-lg border border-border p-4">
                            <div className="flex items-center gap-3">
                                <Icon name={picked.type === 'video' ? 'play_circle' : 'description'} className="text-2xl text-primary" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">{picked.name}</p>
                                    <p className="text-sm text-muted-foreground" aria-live="polite">
                                        {!uploading ? `Uploaded, ${formatSize(picked.size)}`
                                            : progress >= 100 ? 'Finishing…' : `Uploading, ${progress}% of ${formatSize(picked.size)}`}
                                    </p>
                                </div>
                                <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current.click()}>Change</Button>
                            </div>
                            {uploading && (
                                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-200">
                                    <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
                                </div>
                            )}
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => inputRef.current.click()}
                            onDragOver={(event) => { event.preventDefault(); setOver(true); }}
                            onDragLeave={() => setOver(false)}
                            onDrop={(event) => { event.preventDefault(); setOver(false); choose(event.dataTransfer.files?.[0]); }}
                            className={`flex w-full flex-col items-center rounded-lg border-2 border-dashed px-4 py-8 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${over ? 'border-primary bg-accent' : 'border-stone-300 hover:border-primary hover:bg-accent/50'}`}
                        >
                            <Icon name="cloud_upload" className="text-3xl text-primary" />
                            <span className="mt-2 font-medium">
                                {lesson && !wasLink ? 'Replace the file' : 'Choose a file'}<span className="hidden sm:inline"> or drop it here</span>
                            </span>
                            <span className="mt-1 text-sm text-muted-foreground">
                                {lesson && !wasLink
                                    ? `Now: ${[lessonLabel(lesson), formatSize(lesson.file_size)].filter(Boolean).join(', ')}. Leave this alone to keep it.`
                                    : LIMITS_TEXT}
                            </span>
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-2">
                    <Label htmlFor="lesson-link">Web address</Label>
                    <Input id="lesson-link" type="url" inputMode="url" placeholder="https://" value={link} onChange={(event) => { setLink(event.target.value); setProblem(''); }} className="h-11" />
                    <p className="text-sm text-muted-foreground">
                        {embeds ? 'This video will play inside the lesson.' : 'YouTube and Vimeo videos play inside the lesson. Other links open in a new tab.'}
                    </p>
                </div>
            )}

            {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}

            <div className="space-y-2">
                <Label htmlFor="lesson-title">Lesson title</Label>
                <Input id="lesson-title" required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} className="h-11" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="lesson-minutes">Minutes it takes</Label>
                <Input id="lesson-minutes" type="number" inputMode="numeric" min="0" max="999" value={minutes} onChange={(event) => setMinutes(event.target.value)} className="h-11 w-28" />
            </div>
            <div className="flex items-start gap-3">
                <Checkbox id="lesson-required" checked={required} onCheckedChange={(value) => setRequired(value === true)} className="mt-0.5" />
                <Label htmlFor="lesson-required" className="block leading-snug">
                    Required
                    <span className="mt-0.5 block font-normal text-muted-foreground">Mentees must finish it before the next lesson opens.</span>
                </Label>
            </div>

            <DialogFooter>
                <Button type="button" variant="outline" className="h-11" onClick={onClose}>Cancel</Button>
                <Button type="submit" className="h-11" disabled={uploading || save.isPending}>
                    {uploading ? 'Waiting for the upload…' : save.isPending ? 'Saving…' : lesson ? 'Save lesson' : 'Add lesson'}
                </Button>
            </DialogFooter>
        </form>
    );
};

LessonForm.propTypes = {
    moduleId: PropTypes.string.isRequired,
    lesson: PropTypes.object,
    onClose: PropTypes.func.isRequired,
};

const LessonDialog = ({ open, onClose, moduleId, lesson }) => (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
        {/* A click beside the window must not throw away an upload. */}
        <DialogContent className="max-h-[92dvh] overflow-y-auto bg-white" onInteractOutside={(event) => event.preventDefault()}>
            <DialogHeader>
                <DialogTitle>{lesson ? 'Edit lesson' : 'Add a lesson'}</DialogTitle>
                <DialogDescription className="sr-only">Upload a file or add a link, then give the lesson a title.</DialogDescription>
            </DialogHeader>
            <LessonForm moduleId={moduleId} lesson={lesson} onClose={onClose} />
        </DialogContent>
    </Dialog>
);

LessonDialog.propTypes = {
    open: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    moduleId: PropTypes.string.isRequired,
    lesson: PropTypes.object,
};

export default LessonDialog;
