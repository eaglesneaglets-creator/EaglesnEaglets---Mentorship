/** What a lesson is, whether it can be opened, and how to describe it in words. */

/** Embed address for a YouTube or Vimeo link, or null. Their pages cannot play in a <video>. */
export const toExternalEmbed = (url) => {
    if (!url || typeof url !== 'string') return null;
    const youtube = url.match(
        /(?:youtu\.be\/|(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|v\/|live\/))([A-Za-z0-9_-]{11})/,
    );
    if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}?rel=0&playsinline=1`;
    const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
};

const extensionOf = (url = '') => {
    const name = url.split(/[?#]/)[0].split('/').pop() || '';
    return name.includes('.') ? name.split('.').pop().toLowerCase() : '';
};

const OFFICE = {
    doc: 'Word document', docx: 'Word document', ppt: 'PowerPoint slides', pptx: 'PowerPoint slides',
    xls: 'Excel sheet', xlsx: 'Excel sheet',
};

/** How the lesson is shown: embed, video, pdf, image, office or link. */
export const lessonKind = ({ content_type: type, file_url: url } = {}) => {
    if (toExternalEmbed(url)) return 'embed';
    if (type === 'video') return 'video';
    const extension = extensionOf(url);
    if (extension === 'pdf') return 'pdf';
    if (OFFICE[extension]) return 'office';
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension)) return 'image';
    // Older documents were stored without an extension; the reader falls back to a download.
    return type === 'document' ? 'pdf' : 'link';
};

const KIND_LABELS = { embed: 'Video', video: 'Video', pdf: 'PDF', image: 'Picture', link: 'Article' };
const KIND_ICONS = {
    embed: 'play_circle', video: 'play_circle', pdf: 'description', image: 'image', office: 'description', link: 'link',
};

export const lessonLabel = (item) =>
    KIND_LABELS[lessonKind(item)] || OFFICE[extensionOf(item.file_url)] || 'Document';

export const lessonIcon = (item) => KIND_ICONS[lessonKind(item)];

/** "PDF, 12 min" */
export const lessonMeta = (item) =>
    [
        lessonLabel(item),
        item.duration_minutes > 0 && `${item.duration_minutes} min`,
        item.is_required === false && 'optional',
    ].filter(Boolean).join(', ');

export const isDone = (item) => item?.progress?.status === 'completed';

/** A lesson opens once every required lesson before it is done. */
export const isLessonOpen = (items, index) =>
    items.slice(0, index).every((item) => isDone(item) || item.is_required === false);

export const allRequiredDone = (items) => isLessonOpen(items, items.length);

/** Where a mentee should start: the first lesson that is not done. */
export const firstToDo = (items) => items.find((item) => !isDone(item)) || items[0] || null;

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export const siteName = (url) => {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return '';
    }
};

export const formatSize = (bytes) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(mb < 10 ? 1 : 0)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const formatTime = (seconds) =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** "4 lessons, 25 min, quiz" */
export const courseSummary = (course) =>
    [plural(course.item_count, 'lesson'), course.total_duration_minutes > 0 && `${course.total_duration_minutes} min`, course.has_quiz && 'quiz']
        .filter(Boolean).join(', ');

/** What a mentee does next with a course. */
export const nextStep = (course) => {
    if (course.status === 'completed') return 'Review';
    if (course.has_quiz && course.item_count > 0 && course.lessons_done >= course.item_count) return 'Take the quiz';
    return course.status === 'in_progress' ? 'Continue' : 'Start';
};
