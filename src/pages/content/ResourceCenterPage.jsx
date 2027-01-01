import { useState } from 'react';
import { Input } from '@/components/ui/input';
import DashboardLayout from '@shared/components/layout/DashboardLayout';
import LoadError from '@shared/components/ui/LoadError';
import { useAuthStore } from '@store';
import CourseCard, { CourseGridLoading, LearnerCourseCard } from '../../modules/content/components/CourseCard';
import { useAllModules } from '../../modules/content/hooks/useContent';
import { coursePath } from '../../modules/content/utils/course-paths';
import { courseSummary } from '../../modules/content/utils/lessons';

/** Courses that mentors share with every mentee on the platform. */
const ResourceCenterPage = () => {
    const { user } = useAuthStore();
    const [search, setSearch] = useState('');
    const role = user?.role;
    const learner = role === 'eaglet';
    const { data, isLoading, error, refetch } = useAllModules({ visibility: 'all_mentees' });

    const courses = (data || []).filter((course) => course.is_published);
    const query = search.trim().toLowerCase();
    const shown = courses.filter((course) => (
        `${course.title} ${course.description} ${course.created_by_name}`.toLowerCase().includes(query)
    ));

    return (
        <DashboardLayout variant={role || 'eaglet'}>
            <div className="mx-auto w-full max-w-6xl py-2 sm:py-4">
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold leading-tight tracking-normal text-foreground">Resources</h1>
                        <p className="mt-1 text-muted-foreground">Courses shared with every mentee, whichever nest they are in.</p>
                    </div>
                    {courses.length > 0 && (
                        <Input type="search" aria-label="Search resources" placeholder="Search resources" value={search} onChange={(event) => setSearch(event.target.value)} className="h-11 w-full bg-white sm:w-72" />
                    )}
                </div>
                {isLoading ? <CourseGridLoading /> : error ? (
                    <LoadError title="The resources could not be loaded." detail={error.message} onRetry={refetch} />
                ) : courses.length === 0 ? (
                    <div className="rounded-xl border border-border bg-white px-6 py-14 text-center">
                        <h2 className="text-lg font-semibold">Nothing shared yet</h2>
                        <p className="mx-auto mt-1 max-w-md text-muted-foreground">
                            {learner ? 'Courses that mentors share with everyone appear here.' : 'To share a course here, set "Who can see it" to "All mentees" when you edit it.'}
                        </p>
                    </div>
                ) : shown.length === 0 ? (
                    <p className="py-14 text-center text-muted-foreground">Nothing matches &ldquo;{search.trim()}&rdquo;.</p>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {shown.map((course) => (learner ? (
                            <LearnerCourseCard key={course.id} course={course} to={coursePath(role, course.id)} />
                        ) : (
                            <CourseCard key={course.id} course={course} to={coursePath(role, course.id)}>
                                <p className="mt-1 text-sm text-muted-foreground">{course.created_by_name}</p>
                                <p className="mt-auto pt-4 text-sm text-muted-foreground">{courseSummary(course)}</p>
                            </CourseCard>
                        )))}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default ResourceCenterPage;
