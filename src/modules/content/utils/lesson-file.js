/** What the course editor can find out about a file before it is uploaded. */

const VIDEO = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const DOCUMENT = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export const ACCEPTED = [...Object.keys(VIDEO), ...Object.keys(DOCUMENT)].map((extension) => `.${extension}`).join(',');
export const LIMITS_TEXT = 'Video (MP4, MOV or WebM) up to 500 MB. PDF, Word or PowerPoint up to 50 MB.';

const MB = 1024 * 1024;
const extensionOf = (name) => name.split('.').pop().toLowerCase();

/** Check a chosen file: { type, context, file } to upload, or { problem } to show. */
export const checkFile = (file) => {
    const extension = extensionOf(file.name);
    const isVideo = !!VIDEO[extension];
    const mime = VIDEO[extension] || DOCUMENT[extension];
    if (!mime) return { problem: `This kind of file cannot be used. ${LIMITS_TEXT}` };
    const limit = isVideo ? 500 : 50;
    if (file.size > limit * MB) {
        return { problem: `This file is ${Math.round(file.size / MB)} MB. ${isVideo ? 'Videos' : 'Documents'} can be up to ${limit} MB.` };
    }
    if (!file.size) return { problem: 'This file is empty.' };
    return {
        type: isVideo ? 'video' : 'document',
        context: isVideo ? 'content_item' : 'content_document',
        // Browsers leave the type empty for Office files when Office is not installed.
        file: file.type === mime ? file : new File([file], file.name, { type: mime }),
    };
};

/** "week_1-prayer.pdf" becomes "Week 1 prayer" */
export const titleFromName = (name) => {
    const words = name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    return (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, 200);
};

const toPicture = (canvas) => new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob ? new File([blob], 'cover.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', 0.82);
});

const describeVideo = (file) => new Promise((resolve) => {
    const video = document.createElement('video');
    const address = URL.createObjectURL(file);
    let minutes = 0;
    const finish = (thumbnail = null) => {
        clearTimeout(timer);
        video.removeAttribute('src');
        URL.revokeObjectURL(address);
        resolve({ minutes, thumbnail });
    };
    const timer = setTimeout(finish, 10000);
    video.muted = true;
    video.preload = 'auto';
    video.playsInline = true;
    video.onerror = () => finish();
    video.onloadedmetadata = () => {
        minutes = Number.isFinite(video.duration) ? Math.max(1, Math.round(video.duration / 60)) : 0;
        video.currentTime = Math.min(3, (video.duration || 0) / 3);
    };
    video.onseeked = async () => {
        const width = Math.min(video.videoWidth, 960);
        if (!width) return finish();
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = Math.round((width * video.videoHeight) / video.videoWidth);
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        return finish(await toPicture(canvas));
    };
    video.src = address;
});

const describePdf = async (file) => {
    const { openPdf, drawPage } = await import('./pdf');
    const opened = openPdf({ data: await file.arrayBuffer() });
    try {
        const doc = await opened.ready;
        const { canvas, task } = drawPage(await doc.getPage(1), 720);
        await task.promise;
        return { minutes: doc.numPages * 2, thumbnail: await toPicture(canvas) };
    } finally {
        opened.close();
    }
};

/** Length in minutes and a cover picture, when they can be worked out. */
export const describeFile = async ({ type, file }) => {
    try {
        if (type === 'video') return await describeVideo(file);
        if (file.type === DOCUMENT.pdf) return await describePdf(file);
    } catch (error) {
        console.warn('Could not read the file for its length and cover', error);
    }
    return { minutes: 0, thumbnail: null };
};
