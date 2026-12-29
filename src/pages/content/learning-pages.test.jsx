import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ContentViewerPage from './ContentViewerPage';
import CourseEditorPage from './CourseEditorPage';
import MentorCoursesPage from './MentorCoursesPage';

vi.mock('@shared/components/layout/DashboardLayout', () => ({ default: ({ children }) => <div>{children}</div> }));
const session = vi.hoisted(() => ({ role: 'eaglet' }));
vi.mock('@store', () => ({ useAuthStore: () => ({ user: { id: 'u1', role: session.role } }) }));

const link = (id, title, extra) => ({
    id, title, content_type: 'reading', file_url: 'https://site.test/read', duration_minutes: 0, is_required: true,
    progress: { status: 'not_started', percentage: 0, seconds: 0 }, ...extra,
});
let course;
const calls = () => globalThis.fetch.mock.calls.map(([url, options]) => ({ url, method: options?.method, body: options?.body }));
const realFetch = globalThis.fetch;

beforeEach(() => {
    session.role = 'eaglet';
    course = {
        id: 'c1', title: 'Prayer', description: '', nest_name: 'Rising', can_edit: false, is_published: true, points_value: 50,
        difficulty: 'beginner', visibility: 'nest_only',
        items: [link('a', 'First'), link('b', 'Second'), link('c', 'Third')],
        quiz: { title: 'Check', question_count: 2, pass_score: 60, attempts_left: 3, passed: false, open: false },
    };
    globalThis.fetch = vi.fn(async (url, options) => {
        if (options?.method === 'PATCH' && url.includes('/progress/')) {
            const item = course.items.find(({ id }) => url.includes(`/progress/${id}/`));
            item.progress = { status: 'completed', percentage: 100, seconds: 0 };
        }
        const data = url.includes('/modules/c1/') ? course : [];
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => structuredClone({ success: true, data }) };
    });
});
afterEach(() => { globalThis.fetch = realFetch; });

const show = (path, route, element) => render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter>
    </QueryClientProvider>,
);
const openCourse = (query = '') => show(`/learn/c1${query}`, '/learn/:moduleId', <ContentViewerPage />);
const lesson = (title) => screen.findByRole('heading', { level: 2, name: title });

it('walks a mentee through the lessons to the quiz', async () => {
    openCourse();
    await lesson('First');
    const trail = screen.getByRole('complementary', { name: 'Lessons' });
    expect(within(trail).getByRole('button', { name: /^Third/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Mark as done and continue' }));
    await lesson('Second');
    fireEvent.click(screen.getByRole('button', { name: 'Mark as done and continue' }));
    await lesson('Third');
    course.quiz.open = true;
    fireEvent.click(screen.getByRole('button', { name: 'Mark as done' }));
    expect(await screen.findByRole('link', { name: 'Take the quiz' })).toHaveAttribute('href', '/eaglet/modules/c1/quiz');
});

it('starts at the first unfinished lesson and does not open a locked one', async () => {
    course.items[0].progress.status = 'completed';
    openCourse('?lesson=c');
    await lesson('Second');
});

it('says the course is finished only when the quiz is passed too', async () => {
    course.items.forEach((item) => { item.progress.status = 'completed'; });
    course.quiz.passed = true;
    openCourse('?lesson=finish');
    expect(await screen.findByText('You finished Prayer')).toBeInTheDocument();
});

it('lets a mentor look through all lessons without marking them', async () => {
    session.role = 'eagle';
    openCourse('?lesson=c');
    await lesson('Third');
    expect(screen.queryByRole('button', { name: /Mark as done/ })).toBeNull();
    expect(calls().some(({ method }) => method === 'PATCH')).toBe(false);
});

it('editor: saves the details, publishes and moves a lesson', async () => {
    session.role = 'eagle';
    Object.assign(course, { can_edit: true, is_published: false });
    show('/edit/c1', '/edit/:moduleId', <CourseEditorPage />);

    fireEvent.change(await screen.findByLabelText('Course title'), { target: { value: 'New' } });
    fireEvent.change(screen.getByLabelText('Who can see it'), { target: { value: 'all_mentees' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save details' }));
    await waitFor(() => expect(calls().some(({ body }) => body instanceof FormData)).toBe(true));
    const saved = Object.fromEntries(calls().find(({ body }) => body instanceof FormData).body);
    expect(saved).toMatchObject({ title: 'New', visibility: 'all_mentees' });
    expect(saved).not.toHaveProperty('is_published');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(calls().some(({ body }) => body === '{"is_published":true}')).toBe(true));

    fireEvent.click(screen.getByRole('button', { name: 'Move Second up' }));
    await waitFor(() => expect(calls().some(({ body }) => body === '{"items":["b","a","c"]}')).toBe(true));
});

it('editor: a course without lessons cannot be published', async () => {
    session.role = 'eagle';
    Object.assign(course, { can_edit: true, is_published: false, items: [], quiz: null });
    show('/edit/c1', '/edit/:moduleId', <CourseEditorPage />);
    expect(await screen.findByRole('button', { name: 'Publish' })).toBeDisabled();
    expect(screen.getByText('Start with the first lesson')).toBeInTheDocument();
});

it("lists everyone's courses for an admin, past the first page", async () => {
    session.role = 'admin';
    const made = (id, title, name) => ({ id, title, description: '', created_by_name: name, created_at: `2026-01-0${id}`, is_published: true, item_count: 1 });
    globalThis.fetch = vi.fn(async (url) => {
        const listed = url.includes('/content/modules/');
        const data = !listed ? [] : [url.includes('page=2') ? made(1, 'Older', 'Kofi') : made(2, 'Newer', 'Mary')];
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ success: true, data, meta: { pagination: { total_pages: 2 } } }) };
    });
    show('/admin/content', '/admin/content', <MentorCoursesPage />);
    expect(await screen.findByText('Made by Mary')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)).toEqual(['Newer', 'Older']);
    expect(globalThis.fetch.mock.calls.some(([url]) => url.includes('created_by'))).toBe(false);
});
