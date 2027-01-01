import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import DashboardLayout from '@shared/components/layout/DashboardLayout';
import Icon from '@shared/components/ui/Icon';
import LoadError from '@shared/components/ui/LoadError';
import { toast } from '@shared/components/ui/toast-utils';
import { useAuthStore } from '@store';
import FinishPanel from '../../modules/content/components/lesson/FinishPanel';
import LessonBody from '../../modules/content/components/lesson/LessonBody';
import LessonTrail from '../../modules/content/components/lesson/LessonTrail';
import { useModuleDetail, useUpdateProgress } from '../../modules/content/hooks/useContent';
import { coursesPath, editCoursePath, menteeLink } from '../../modules/content/utils/course-paths';
import {
    allRequiredDone, firstToDo, isDone, isLessonOpen, lessonIcon, lessonMeta, plural,
} from '../../modules/content/utils/lessons';

const FINISH = 'finish';

const ContentViewerPage = () => {
    const { moduleId } = useParams();
    const [params, setParams] = useSearchParams();
    const { user } = useAuthStore();
    const [trailOpen, setTrailOpen] = useState(false);
    const scrollRef = useRef(null);

    const { data: response, isLoading, error, refetch } = useModuleDetail(moduleId);
    const { mutate: saveProgress, isPending: saving, variables } = useUpdateProgress(moduleId);
    const course = response?.data;
    const items = useMemo(() => course?.items || [], [course]);

    const role = user?.role;
    const learner = role === 'eaglet';
    const home = coursesPath(role);

    // Which lesson is open is kept in the address, so a refresh or link returns to it.
    const wanted = params.get('lesson');
    const [startId, setStartId] = useState(null);
    if (!startId && items.length) {
        const finished = learner && allRequiredDone(items);
        setStartId((finished ? items[0] : firstToDo(items)).id);
    }
    const wantedIndex = items.findIndex((item) => item.id === wanted);
    const allowed = wantedIndex >= 0 && (!learner || isLessonOpen(items, wantedIndex));
    const currentId = learner && wanted === FINISH ? FINISH : allowed ? wanted : startId;
    const index = items.findIndex((item) => item.id === currentId);
    const item = items[index];
    const done = isDone(item);
    const hasNext = index < items.length - 1;
    const doneCount = items.filter(isDone).length;
    const percent = items.length ? Math.round((doneCount / items.length) * 100) : 0;

    const open = useCallback((id) => {
        setParams({ lesson: id }, { replace: true });
        setTrailOpen(false);
    }, [setParams]);

    useEffect(() => { scrollRef.current?.scrollTo?.(0, 0); }, [currentId]);

    const itemId = item?.id;
    const report = useCallback((percentage, seconds) => {
        if (itemId && !done) {
            saveProgress({ itemId, data: { progress_percentage: percentage, watch_duration_seconds: seconds } });
        }
    }, [itemId, done, saveProgress]);

    const goOn = () => open(hasNext ? items[index + 1].id : FINISH);

    const markDone = () => saveProgress(
        { itemId, data: { progress_percentage: 100, watch_duration_seconds: item.progress?.seconds || 0 } },
        { onSuccess: goOn },
    );
    const marking = saving && variables?.data.progress_percentage === 100;

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(menteeLink(moduleId));
            toast.success('Link copied. Mentees can open it.');
        } catch {
            toast.error('Could not copy the link.');
        }
    };

    const stops = useMemo(() => {
        const list = items.map((lesson, position) => ({
            id: lesson.id,
            title: lesson.title,
            meta: lessonMeta(lesson),
            icon: lessonIcon(lesson),
            state: !learner ? 'plain' : isDone(lesson) ? 'done' : isLessonOpen(items, position) ? 'open' : 'locked',
        }));
        if (learner && items.length) {
            const quiz = course.quiz;
            const finished = allRequiredDone(items) && (!quiz || quiz.passed);
            list.push({
                id: FINISH,
                title: quiz ? quiz.title : 'Finish',
                meta: quiz ? `Quiz, ${plural(quiz.question_count, 'question')}` : 'Complete the course',
                icon: quiz ? 'quiz' : 'flag',
                state: finished ? 'done' : (quiz ? quiz.open : allRequiredDone(items)) ? 'open' : 'locked',
            });
        }
        return list;
    }, [items, course, learner]);

    const trail = <LessonTrail stops={stops} currentId={currentId} onSelect={open} />;

    const mainAction = done ? (
        <Button size="lg" className="h-11 px-5" onClick={goOn}>
            {hasNext ? 'Next lesson' : course?.quiz && !course.quiz.passed ? 'Go to the quiz' : 'Finish'}
        </Button>
    ) : (
        <Button size="lg" className="h-11 px-5" onClick={markDone} disabled={marking}>
            <Icon name="check" />
            {marking ? 'Saving…' : hasNext ? 'Mark as done and continue' : 'Mark as done'}
        </Button>
    );

    return (
        <DashboardLayout variant={role || 'eaglet'} hideHeader fullWidth noPadding fullHeight>
            <div className="flex h-full flex-col overflow-hidden bg-background">
                <header className="shrink-0 border-b border-border bg-white">
                    <div className="flex h-16 items-center gap-2 px-2 sm:gap-3 sm:px-5">
                        <Button variant="ghost" size="icon-lg" asChild>
                            <Link to={home} aria-label={learner ? 'Back to Learning' : 'Back to courses'}><Icon name="arrow_back" /></Link>
                        </Button>
                        <div className="min-w-0 flex-1">
                            <h1 className="truncate text-base font-semibold leading-tight tracking-normal text-foreground sm:text-lg">
                                {course?.title || (isLoading ? 'Loading…' : 'Course')}
                            </h1>
                            <p className="truncate text-[13px] text-muted-foreground">
                                {item ? `Lesson ${index + 1} of ${items.length}` : currentId === FINISH ? `${doneCount} of ${items.length} lessons done` : course?.nest_name || ''}
                                {item && course?.nest_name ? `, ${course.nest_name}` : ''}
                            </p>
                        </div>
                        {learner && items.length > 0 && (
                            <div className="hidden w-44 items-center gap-3 md:flex">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-label="Course progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                                    <div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
                                </div>
                                <span className="text-sm font-medium tabular-nums">{percent}%</span>
                            </div>
                        )}
                        {course?.can_edit && (
                            <>
                                <Button variant="ghost" size="icon-lg" onClick={copyLink} aria-label="Copy link for mentees" title="Copy link for mentees"><Icon name="link" /></Button>
                                <Button variant="outline" asChild className="h-10">
                                    <Link to={editCoursePath(role, moduleId)}><Icon name="edit" /> <span>Edit<span className="hidden sm:inline"> course</span></span></Link>
                                </Button>
                            </>
                        )}
                        {items.length > 0 && (
                            <Button variant="outline" className="h-10 xl:hidden" onClick={() => setTrailOpen(true)}>
                                <Icon name="list_alt" /> Lessons
                            </Button>
                        )}
                    </div>
                </header>

                <div className="flex min-h-0 flex-1">
                    <aside aria-label="Lessons" className="hidden w-80 shrink-0 overflow-y-auto border-r border-border bg-white xl:block">{trail}</aside>

                    <div className="flex min-w-0 flex-1 flex-col">
                        <div ref={scrollRef} className="flex-1 overflow-y-auto">
                            <div className="mx-auto max-w-4xl px-3 py-5 sm:px-6 sm:py-8">
                                {isLoading ? (
                                    <div role="status" aria-label="Loading" className="animate-pulse space-y-4 motion-reduce:animate-none">
                                        <div className="h-7 w-2/3 rounded bg-stone-200" />
                                        <div className="aspect-video rounded-lg bg-stone-200" />
                                    </div>
                                ) : error ? (
                                    error.status === 404 ? (
                                        <div className="py-16 text-center">
                                            <h2 className="text-xl font-semibold">This course is not available</h2>
                                            <p className="mx-auto mt-2 max-w-sm text-muted-foreground">It was removed, is not published yet, or belongs to a nest you are not in.</p>
                                            <Button asChild className="mt-6"><Link to={home}>{learner ? 'Back to Learning' : 'Back to courses'}</Link></Button>
                                        </div>
                                    ) : <LoadError title="The course could not be loaded." detail={error.message} onRetry={refetch} />
                                ) : currentId === FINISH ? (
                                    <FinishPanel course={course} onOpenLesson={open} />
                                ) : item ? (
                                    <article>
                                        <h2 className="text-xl font-semibold leading-snug tracking-normal text-balance text-foreground sm:text-2xl">{item.title}</h2>
                                        <p className="mb-4 mt-1 text-sm text-muted-foreground">{lessonMeta(item)}</p>
                                        <LessonBody
                                            key={item.id}
                                            moduleId={moduleId}
                                            item={item}
                                            learner={learner}
                                            onProgress={learner ? report : undefined}
                                            onFinished={learner ? (seconds) => report(100, seconds) : undefined}
                                        />
                                        {index === 0 && (course.description || course.created_by) && (
                                            <section className="mt-8 border-t border-border pt-6">
                                                <h3 className="font-semibold">About this course</h3>
                                                {course.description && <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-muted-foreground">{course.description}</p>}
                                                {course.created_by?.full_name && <p className="mt-3 text-sm text-muted-foreground">Made by {course.created_by.full_name}</p>}
                                            </section>
                                        )}
                                    </article>
                                ) : (
                                    <div className="py-16 text-center">
                                        <h2 className="text-xl font-semibold">No lessons yet</h2>
                                        <p className="mt-2 text-muted-foreground">{course?.can_edit ? 'Add the first lesson to this course.' : 'Lessons will appear here when they are added.'}</p>
                                        {course?.can_edit && <Button asChild className="mt-6"><Link to={editCoursePath(role, moduleId)}>Add a lesson</Link></Button>}
                                    </div>
                                )}
                            </div>
                        </div>

                        {item && (
                            <footer className="shrink-0 border-t border-border bg-white px-3 py-3 max-lg:pb-3 sm:px-6">
                                <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
                                    <Button variant="outline" size="lg" className="h-11" disabled={index === 0} onClick={() => open(items[index - 1].id)} aria-label="Previous lesson">
                                        <Icon name="arrow_back" /> <span className="hidden sm:inline">Previous</span>
                                    </Button>
                                    <div className="flex items-center gap-2">
                                        {learner && !done && item.is_required === false && (
                                            <Button variant="ghost" size="lg" className="h-11" onClick={goOn}>Skip</Button>
                                        )}
                                        {learner ? mainAction : (
                                            <Button size="lg" className="h-11" disabled={!hasNext} onClick={goOn}>Next lesson</Button>
                                        )}
                                    </div>
                                </div>
                            </footer>
                        )}
                    </div>
                </div>
            </div>

            <Sheet open={trailOpen} onOpenChange={setTrailOpen}>
                <SheetContent className="w-[88vw] gap-0 overflow-y-auto bg-white p-0 sm:max-w-sm">
                    <SheetTitle className="border-b border-border px-5 py-5 text-base">Lessons</SheetTitle>
                    <SheetDescription className="sr-only">Choose a lesson to open.</SheetDescription>
                    {trail}
                </SheetContent>
            </Sheet>
        </DashboardLayout>
    );
};

export default ContentViewerPage;
