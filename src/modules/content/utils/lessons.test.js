import { describe, expect, it } from 'vitest';
import { checkFile, titleFromName } from './lesson-file';
import {
    allRequiredDone, firstToDo, isLessonOpen, lessonKind, lessonMeta, nextStep, toExternalEmbed,
} from './lessons';

const done = { progress: { status: 'completed' } };

describe('lessonKind', () => {
    it.each([
        ['video', 'https://x.test/media/a.mp4', 'video'],
        ['video', 'https://youtu.be/dQw4w9WgXcQ', 'embed'],
        ['reading', 'https://www.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ', 'embed'],
        ['document', 'https://x.test/media/a.PDF?x=1', 'pdf'],
        ['document', 'https://x.test/media/a.docx', 'office'],
        ['document', 'https://x.test/raw/upload/old-file', 'pdf'],
        ['reading', 'https://site.test/an-article', 'link'],
        ['reading', 'https://site.test/v1.2/article', 'link'],
    ])('%s %s is shown as %s', (type, url, kind) => {
        expect(lessonKind({ content_type: type, file_url: url })).toBe(kind);
    });

    it('describes a lesson in words', () => {
        expect(lessonMeta({ content_type: 'document', file_url: '/a.pptx', duration_minutes: 5, is_required: false }))
            .toBe('PowerPoint slides, 5 min, optional');
    });

    it('does not embed other sites', () => {
        expect(toExternalEmbed('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    });
});

describe('the order of lessons', () => {
    const items = [{ id: 1, ...done }, { id: 2, is_required: false }, { id: 3, is_required: true }, { id: 4 }];

    it('optional lessons do not block the next one, required ones do', () => {
        expect(items.map((_, index) => isLessonOpen(items, index))).toEqual([true, true, true, false]);
        expect(allRequiredDone(items)).toBe(false);
        expect(firstToDo(items).id).toBe(2);
    });
});

it('tells a mentee what to do next', () => {
    const course = { item_count: 2, lessons_done: 2, has_quiz: true, status: 'in_progress' };
    expect(nextStep(course)).toBe('Take the quiz');
    expect(nextStep({ ...course, lessons_done: 1 })).toBe('Continue');
    expect(nextStep({ ...course, status: 'completed' })).toBe('Review');
    expect(nextStep({ ...course, lessons_done: 0, status: 'not_started' })).toBe('Start');
});

describe('files chosen for a lesson', () => {
    const file = (name, size, type = '') => {
        const made = new File(['x'], name, { type });
        Object.defineProperty(made, 'size', { value: size });
        return made;
    };

    it('fills in the type that Windows leaves empty for Word files', () => {
        const checked = checkFile(file('plan.docx', 100));
        expect(checked).toMatchObject({ type: 'document', context: 'content_document' });
        expect(checked.file.type).toContain('wordprocessingml');
    });

    it('explains why a file cannot be used', () => {
        expect(checkFile(file('app.exe', 10)).problem).toContain('cannot be used');
        expect(checkFile(file('big.pdf', 60 * 1024 * 1024)).problem).toBe('This file is 60 MB. Documents can be up to 50 MB.');
        expect(checkFile(file('film.mp4', 60 * 1024 * 1024)).problem).toBeUndefined();
        expect(checkFile(file('empty.pdf', 0)).problem).toContain('empty');
    });

    it('makes a title from the file name', () => {
        expect(titleFromName('week_1-morning  prayer.final.pdf')).toBe('Week 1 morning prayer.final');
    });
});
