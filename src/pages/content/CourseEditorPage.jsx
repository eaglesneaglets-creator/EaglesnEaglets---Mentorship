import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DashboardLayout from '@shared/components/layout/DashboardLayout';
import { ConfirmModal } from '@shared/components/ui/ConfirmModal';
import Icon from '@shared/components/ui/Icon';
import LoadError from '@shared/components/ui/LoadError';
import { toast } from '@shared/components/ui/toast-utils';
import { sanitizeImageUrl } from '@shared/utils/sanitize';
import { useAuthStore } from '@store';
import LessonDialog from '../../modules/content/components/editor/LessonDialog';
import QuizDialog from '../../modules/content/components/editor/QuizDialog';
import {
    useCreateModule, useDeleteLesson, useModuleDetail, useReorderLessons, useUpdateModule,
} from '../../modules/content/hooks/useContent';
import { useDeleteQuiz } from '../../modules/content/hooks/useModuleQuiz';
import { coursePath, coursesPath, editCoursePath } from '../../modules/content/utils/course-paths';
import { lessonIcon, lessonMeta, plural } from '../../modules/content/utils/lessons';
import { useNests, useOwnedNests } from '../../modules/nest/hooks/useNests';

const selectClass = 'h-11 w-full rounded-md border border-input bg-white px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm';
const rowsOf = (response) => response?.data?.results || response?.data || response?.results || [];

/* Title, description and settings. Used for a new course and for an existing one. */
const DetailsForm = ({ course, nests, isAdmin, saving, onSave }) => {
    const [form, setForm] = useState({
        title: course?.title || '',
        description: course?.description || '',
        difficulty: course?.difficulty || 'beginner',
        visibility: course?.visibility || 'nest_only',
        points_value: course?.points_value ?? 100,
        nest: '',
    });
    const [cover, setCover] = useState(null); // { file, preview }
    useEffect(() => () => { if (cover) URL.revokeObjectURL(cover.preview); }, [cover]);

    const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
    const picture = cover?.preview || sanitizeImageUrl(course?.thumbnail_url);

    const chooseCover = (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
            toast.error('Choose a JPG, PNG or WebP picture of up to 5 MB.');
            return;
        }
        setCover({ file, preview: URL.createObjectURL(file) });
    };

    const submit = (event) => {
        event.preventDefault();
        const data = new FormData();
        const { nest, ...details } = form;
        Object.entries({ ...details, points_value: Math.max(0, Math.round(Number(form.points_value) || 0)) })
            .forEach(([key, value]) => data.append(key, value));
        if (!course) {
            const owner = nest || (isAdmin ? '' : nests[0]?.id);
            if (owner) data.append('nest', owner);
        }
        if (cover) data.append('thumbnail', cover.file);
        onSave(data);
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="course-title">Course title</Label>
                <Input id="course-title" required maxLength={200} value={form.title} onChange={set('title')} className="h-11 bg-white" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="course-description">What mentees will learn</Label>
                <Textarea id="course-description" rows={4} value={form.description} onChange={set('description')} className="bg-white" />
            </div>
            {!course && (isAdmin || nests.length > 1) && (
                <div className="space-y-2">
                    <Label htmlFor="course-nest">Nest</Label>
                    <select id="course-nest" value={form.nest} onChange={set('nest')} className={selectClass}>
                        {isAdmin && <option value="">No nest, open to everyone</option>}
                        {nests.map((nest) => <option key={nest.id} value={nest.id}>{nest.name}</option>)}
                    </select>
                </div>
            )}
            <div className="space-y-2">
                <Label htmlFor="course-visibility">Who can see it</Label>
                <select id="course-visibility" value={form.visibility} onChange={set('visibility')} className={selectClass}>
                    <option value="nest_only">Members of the nest, under Learning</option>
                    <option value="all_mentees">All mentees, under Resources</option>
                </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                    <Label htmlFor="course-level">Level</Label>
                    <select id="course-level" value={form.difficulty} onChange={set('difficulty')} className={selectClass}>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                    </select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="course-points">Points for finishing</Label>
                    <Input id="course-points" type="number" inputMode="numeric" min="0" value={form.points_value} onChange={set('points_value')} className="h-11 bg-white" />
                </div>
            </div>
            <div className="space-y-2">
                <p className="text-sm font-medium leading-none">Cover picture</p>
                <div className="flex items-center gap-3">
                    <div className="flex aspect-video w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                        {picture ? <img src={picture} alt="Current cover" className="size-full object-cover" /> : <Icon name="image" className="text-2xl text-stone-400" />}
                    </div>
                    <div>
                        <label className="inline-flex h-10 cursor-pointer items-center rounded-md border border-input bg-white px-4 text-sm font-medium hover:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring">
                            {picture ? 'Change picture' : 'Choose picture'}
                            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={chooseCover} />
                        </label>
                        {!picture && <p className="mt-1.5 text-sm text-muted-foreground">Leave it empty to use a picture from the first lesson.</p>}
                    </div>
                </div>
            </div>
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={saving}>
                {saving ? 'Saving…' : course ? 'Save details' : 'Create course and add lessons'}
            </Button>
        </form>
    );
};

DetailsForm.propTypes = {
    course: PropTypes.object,
    nests: PropTypes.array.isRequired,
    isAdmin: PropTypes.bool,
    saving: PropTypes.bool,
    onSave: PropTypes.func.isRequired,
};

/* The lessons in order, with the quiz as the last stop. */
const LessonList = ({ course, onConfirm }) => {
    const [editing, setEditing] = useState(null); // null, 'new' or a lesson
    const [quizOpen, setQuizOpen] = useState(false);
    const remove = useDeleteLesson(course.id);
    const reorder = useReorderLessons(course.id);
    const removeQuiz = useDeleteQuiz(course.id);
    const { items, quiz } = course;

    const move = (from, to) => {
        const ids = items.map((item) => item.id);
        ids.splice(to, 0, ...ids.splice(from, 1));
        reorder.mutate(ids);
    };
    const action = (label, icon, onClick, disabled) => (
        <Button type="button" variant="ghost" size="icon-lg" aria-label={label} title={label} onClick={onClick} disabled={disabled}><Icon name={icon} /></Button>
    );
    const stop = 'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 bg-white text-sm';

    return (
        <section aria-labelledby="lessons-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="lessons-heading" className="text-lg font-semibold">Lessons</h2>
                {items.length > 0 && <Button onClick={() => setEditing('new')} className="h-10"><Icon name="add" /> Add lesson</Button>}
            </div>

            {items.length === 0 ? (
                <div className="rounded-lg border border-border bg-white px-6 py-12 text-center">
                    <p className="font-semibold">Start with the first lesson</p>
                    <p className="mx-auto mt-1 max-w-sm text-muted-foreground">Upload a video, a PDF or a Word file, or add a link to an article or YouTube video.</p>
                    <Button size="lg" className="mt-5" onClick={() => setEditing('new')}><Icon name="add" /> Add lesson</Button>
                </div>
            ) : (
                <ol className="rounded-lg border border-border bg-white">
                    {items.map((item, index) => (
                        <li key={item.id} className="relative flex flex-wrap items-center gap-x-3 px-4 py-3 sm:flex-nowrap">
                            <span aria-hidden className="absolute bottom-[-1rem] left-[31px] top-8 w-0.5 bg-stone-200" />
                            <span className={`${stop} border-primary font-semibold text-primary`}>{index + 1}</span>
                            <div className="min-w-0 flex-1 basis-[70%] sm:basis-0">
                                <p className="font-medium leading-snug [overflow-wrap:anywhere]">{item.title}</p>
                                <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Icon name={lessonIcon(item)} /> {lessonMeta(item)}</p>
                            </div>
                            <div className="ml-9 flex sm:ml-0">
                                {action(`Move ${item.title} up`, 'arrow_upward', () => move(index, index - 1), index === 0 || reorder.isPending)}
                                {action(`Move ${item.title} down`, 'arrow_downward', () => move(index, index + 1), index === items.length - 1 || reorder.isPending)}
                                {action(`Edit ${item.title}`, 'edit', () => setEditing(item))}
                                {action(`Delete ${item.title}`, 'delete', () => onConfirm({
                                    title: 'Delete this lesson?',
                                    message: `"${item.title}" and the progress mentees made in it will be gone.${items.length === 1 && course.is_published ? ' It is the only lesson, so the course goes back to draft.' : ''}`,
                                    confirmLabel: 'Delete lesson',
                                    onConfirm: () => remove.mutate(item.id, { onSuccess: () => toast.success('Lesson deleted') }),
                                }))}
                            </div>
                        </li>
                    ))}
                    <li className="relative flex items-center gap-3 px-4 py-3">
                        <span className={`${stop} ${quiz ? 'border-primary text-primary' : 'border-dashed border-stone-300 text-stone-500'}`}><Icon name="quiz" /></span>
                        <div className="min-w-0 flex-1">
                            <p className="font-medium leading-snug">{quiz ? quiz.title : 'Quiz'}</p>
                            <p className="text-sm text-muted-foreground">
                                {quiz ? `${plural(quiz.question_count, 'question')}, pass at ${quiz.pass_score}%` : 'Optional. Check what mentees learned.'}
                            </p>
                        </div>
                        {quiz ? (
                            <div className="flex">
                                {action('Edit quiz', 'edit', () => setQuizOpen(true))}
                                {action('Remove quiz', 'delete', () => onConfirm({
                                    title: 'Remove the quiz?',
                                    message: 'The questions and the results of mentees will be gone.',
                                    confirmLabel: 'Remove quiz',
                                    onConfirm: () => removeQuiz.mutate(),
                                }))}
                            </div>
                        ) : <Button variant="outline" className="h-10" onClick={() => setQuizOpen(true)}>Add quiz</Button>}
                    </li>
                </ol>
            )}

            <LessonDialog open={!!editing} onClose={() => setEditing(null)} moduleId={course.id} lesson={editing === 'new' ? null : editing} />
            <QuizDialog open={quizOpen} onClose={() => setQuizOpen(false)} moduleId={course.id} hasQuiz={!!quiz} />
        </section>
    );
};

LessonList.propTypes = {
    course: PropTypes.object.isRequired,
    onConfirm: PropTypes.func.isRequired,
};

const CourseEditorPage = () => {
    const { moduleId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [confirm, setConfirm] = useState(null);
    const role = user?.role;
    const isAdmin = role === 'admin';

    const { data: response, isLoading, error, refetch } = useModuleDetail(moduleId);
    const owned = useOwnedNests();
    const all = useNests();
    const nests = rowsOf(isAdmin ? all.data : owned.data);
    const nestsLoading = isAdmin ? all.isLoading : owned.isLoading;

    const create = useCreateModule();
    const update = useUpdateModule();
    const course = response?.data;

    const setPublished = (isPublished) => update.mutate(
        { id: moduleId, data: { is_published: isPublished }, quiet: true },
        { onSuccess: () => toast.success(isPublished ? 'Published. Mentees can open it now.' : 'Unpublished. Mentees no longer see it.') },
    );

    let body;
    if (!moduleId) {
        body = !isAdmin && !nestsLoading && nests.length === 0 ? (
            <div className="max-w-xl rounded-lg border border-border bg-white p-6">
                <h2 className="text-lg font-semibold">You need a nest first</h2>
                <p className="mt-1 text-muted-foreground">Courses belong to a nest, so your mentees know where to find them.</p>
                <Button asChild className="mt-5 h-11"><Link to="/eagle/nests">Go to My Nest</Link></Button>
            </div>
        ) : (
            <div className="max-w-xl">
                <DetailsForm
                    nests={nests}
                    isAdmin={isAdmin}
                    saving={create.isPending || nestsLoading}
                    onSave={(data) => create.mutate(data, {
                        onSuccess: (made) => navigate(editCoursePath(role, made.data.id), { replace: true }),
                    })}
                />
            </div>
        );
    } else if (isLoading) {
        body = <div role="status" aria-label="Loading the course" className="h-72 animate-pulse rounded-lg bg-stone-200 motion-reduce:animate-none" />;
    } else if (error || !course?.can_edit) {
        body = <LoadError title={error?.status === 404 || !error ? 'You cannot edit this course.' : 'The course could not be loaded.'} detail={error?.message} onRetry={refetch} />;
    } else {
        body = (
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <LessonList course={course} onConfirm={setConfirm} />
                <section aria-labelledby="details-heading">
                    <h2 id="details-heading" className="mb-3 flex h-10 items-center text-lg font-semibold">Details</h2>
                    <DetailsForm
                        key={course.id}
                        course={course}
                        nests={nests}
                        saving={update.isPending}
                        onSave={(data) => update.mutate({ id: moduleId, data })}
                    />
                </section>
            </div>
        );
    }

    return (
        <DashboardLayout variant={role || 'eagle'}>
            <div className="mx-auto w-full max-w-6xl py-2 sm:py-4">
                <Link to={coursesPath(role)} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary">
                    <Icon name="arrow_back" /> Courses
                </Link>
                <div className="mb-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-semibold leading-tight tracking-normal text-balance text-foreground">{moduleId ? course?.title || 'Course' : 'New course'}</h1>
                        {course?.can_edit && (
                            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <Badge variant={course.is_published ? 'default' : 'outline'}>{course.is_published ? 'Published' : 'Draft'}</Badge>
                                {course.nest_name || 'Open to everyone'}
                            </p>
                        )}
                    </div>
                    {course?.can_edit && (
                        <div className="flex flex-wrap gap-2">
                            {course.items.length > 0 && <Button variant="outline" asChild className="h-11"><Link to={coursePath(role, moduleId)}><Icon name="visibility" /> Preview</Link></Button>}
                            {course.is_published ? (
                                <Button variant="outline" className="h-11" disabled={update.isPending} onClick={() => setConfirm({
                                    title: 'Unpublish this course?',
                                    message: 'Mentees will not see it until you publish it again. Their progress is kept.',
                                    confirmLabel: 'Unpublish',
                                    variant: 'primary',
                                    onConfirm: () => setPublished(false),
                                })}>Unpublish</Button>
                            ) : (
                                <Button className="h-11 px-6" disabled={update.isPending || !course.items.length} title={course.items.length ? undefined : 'Add a lesson first'} onClick={() => setPublished(true)}>Publish</Button>
                            )}
                        </div>
                    )}
                </div>
                {body}
            </div>
            <ConfirmModal config={confirm} onClose={() => setConfirm(null)} />
        </DashboardLayout>
    );
};

export default CourseEditorPage;
