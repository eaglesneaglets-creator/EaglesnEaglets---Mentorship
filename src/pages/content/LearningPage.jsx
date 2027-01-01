import { Link, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import DashboardLayout from '@shared/components/layout/DashboardLayout';
import Icon from '@shared/components/ui/Icon';
import LoadError from '@shared/components/ui/LoadError';
import { formatDate } from '@shared/utils';
import { sanitizeImageUrl } from '@shared/utils/sanitize';
import { CourseGridLoading, CourseSteps, LearnerCourseCard } from '../../modules/content/components/CourseCard';
import { useAllModules } from '../../modules/content/hooks/useContent';
import { useMyStandaloneAssignments } from '../../modules/content/hooks/useStandaloneAssignment';
import { coursePath, quizPath } from '../../modules/content/utils/course-paths';
import { nextStep, plural } from '../../modules/content/utils/lessons';

const handedIn = (assignment) => ['submitted', 'graded'].includes(assignment.my_submission_status);
const openCourse = (course) => (nextStep(course) === 'Take the quiz' ? quizPath(course.id) : coursePath('eaglet', course.id));

/* The course the mentee is in the middle of. */
const CurrentCourse = ({ course }) => {
    const cover = sanitizeImageUrl(course.thumbnail_url);
    return (
        <section aria-label="Course in progress" className="mb-8 grid overflow-hidden rounded-xl bg-primary-700 text-white sm:grid-cols-[2fr_3fr]">
            {cover && <img src={cover} alt="" className="hidden size-full max-h-64 object-cover object-top sm:block" />}
            <div className={`flex flex-col p-6 sm:p-8 ${cover ? '' : 'sm:col-span-2'}`}>
                <h2 className="text-xl font-semibold leading-snug tracking-normal text-balance sm:text-2xl">{course.title}</h2>
                <p className="mt-1 text-primary-100">{course.lessons_done} of {plural(course.item_count, 'lesson')} done</p>
                <CourseSteps done={course.lessons_done} total={course.item_count} className="mt-4 max-w-md [&_.bg-primary]:bg-primary-light [&_.bg-stone-200]:bg-white/20" />
                <Button size="lg" variant="outline" asChild className="mt-6 h-11 self-start border-transparent px-6 text-primary">
                    <Link to={openCourse(course)}>{nextStep(course)}</Link>
                </Button>
            </div>
        </section>
    );
};

CurrentCourse.propTypes = { course: PropTypes.object.isRequired };

const Empty = ({ title, children }) => (
    <div className="rounded-xl border border-border bg-white px-6 py-14 text-center">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mx-auto mt-1 max-w-md text-muted-foreground">{children}</p>
    </div>
);

Empty.propTypes = { title: PropTypes.string.isRequired, children: PropTypes.node };

const Courses = () => {
    const { data, isLoading, error, refetch } = useAllModules({ visibility: 'nest_only' });
    if (isLoading) return <CourseGridLoading />;
    if (error) return <LoadError title="Your courses could not be loaded." detail={error.message} onRetry={refetch} />;

    const courses = data || [];
    if (!courses.length) {
        return <Empty title="No courses yet">When your mentor publishes a course, it appears here. Meanwhile, look around in <Link to="/eaglet/resources" className="font-medium text-primary underline-offset-4 hover:underline">Resources</Link>.</Empty>;
    }
    const current = courses.find((course) => course.status === 'in_progress');
    const toDo = courses.filter((course) => course !== current && course.status !== 'completed');
    const finished = courses.filter((course) => course.status === 'completed');
    const grid = (list) => (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((course) => <LearnerCourseCard key={course.id} course={course} to={openCourse(course)} />)}
        </div>
    );
    return (
        <>
            {current && <CurrentCourse course={current} />}
            {toDo.length > 0 && grid(toDo)}
            {finished.length > 0 && (
                <section className={current || toDo.length ? 'mt-10' : ''}>
                    <h2 className="mb-4 text-lg font-semibold">Finished</h2>
                    {grid(finished)}
                </section>
            )}
        </>
    );
};

const AssignmentRow = ({ assignment, now }) => {
    const state = assignment.my_submission_status;
    const late = !handedIn(assignment) && assignment.due_date && new Date(assignment.due_date).getTime() < now;
    return (
        <li className="relative flex items-center gap-4 px-4 py-4 focus-within:bg-accent hover:bg-muted sm:px-5">
            <div className="min-w-0 flex-1">
                <h3 className="font-medium leading-snug">
                    <Link to={`/eaglet/assignments/standalone/${assignment.id}`} className="outline-none after:absolute after:inset-0">{assignment.title}</Link>
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                    {late ? <span className="font-medium text-destructive">Was due {formatDate(assignment.due_date)}</span>
                        : assignment.due_date ? `Due ${formatDate(assignment.due_date)}` : 'No due date'}
                    {assignment.points_value > 0 && `, ${plural(assignment.points_value, 'point')}`}
                    {assignment.nest_name && `, ${assignment.nest_name}`}
                </p>
            </div>
            {state === 'returned' && <Badge variant="destructive">Needs changes</Badge>}
            {state === 'submitted' && <Badge variant="outline">Waiting for feedback</Badge>}
            {state === 'graded' && <Badge>Graded</Badge>}
            <Icon name="chevron_right" className="text-xl text-stone-400" />
        </li>
    );
};

AssignmentRow.propTypes = { assignment: PropTypes.object.isRequired, now: PropTypes.number.isRequired };

const Assignments = ({ query }) => {
    const { data, isLoading, error, refetch, dataUpdatedAt } = query;
    if (isLoading) return <div role="status" aria-label="Loading assignments" className="h-52 animate-pulse rounded-xl bg-stone-200 motion-reduce:animate-none" />;
    if (error) return <LoadError title="Your assignments could not be loaded." detail={error.message} onRetry={refetch} />;
    const assignments = data?.data || data?.results || [];
    if (!assignments.length) return <Empty title="No assignments yet">Tasks your mentor sends to your nest appear here.</Empty>;

    const due = (assignment) => (assignment.due_date ? new Date(assignment.due_date).getTime() : Infinity);
    const toDo = assignments.filter((a) => !handedIn(a)).sort((a, b) => (due(a) === due(b) ? 0 : due(a) - due(b)));
    const group = (title, list) => list.length > 0 && (
        <section className="mb-8">
            <h2 className="mb-3 text-lg font-semibold">{title}</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
                {list.map((assignment) => <AssignmentRow key={assignment.id} assignment={assignment} now={dataUpdatedAt} />)}
            </ul>
        </section>
    );
    return <>{group('To do', toDo)}{group('Handed in', assignments.filter(handedIn))}</>;
};

Assignments.propTypes = { query: PropTypes.object.isRequired };

/** Everything a mentee has to learn: the courses of their nests and the assignments. */
const LearningPage = () => {
    const [params, setParams] = useSearchParams();
    const assignments = useMyStandaloneAssignments();
    const open = (assignments.data?.data || assignments.data?.results || []).filter((a) => !handedIn(a)).length;

    return (
        <DashboardLayout variant="eaglet">
            <div className="mx-auto w-full max-w-6xl py-2 sm:py-4">
                <h1 className="mb-5 text-2xl font-semibold leading-tight tracking-normal text-foreground">Learning</h1>
                <Tabs
                    value={params.get('tab') === 'assignments' ? 'assignments' : 'courses'}
                    onValueChange={(tab) => setParams(tab === 'assignments' ? { tab } : {}, { replace: true })}
                >
                    <TabsList className="mb-5 h-11 bg-stone-200/70">
                        <TabsTrigger value="courses" className="px-5">Courses</TabsTrigger>
                        <TabsTrigger value="assignments" className="px-5">Assignments{open > 0 && ` (${open} to do)`}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="courses"><Courses /></TabsContent>
                    <TabsContent value="assignments"><Assignments query={assignments} /></TabsContent>
                </Tabs>
            </div>
        </DashboardLayout>
    );
};

export default LearningPage;
