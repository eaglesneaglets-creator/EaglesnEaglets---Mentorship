import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import DashboardLayout from '@shared/components/layout/DashboardLayout';
import { ConfirmModal } from '@shared/components/ui/ConfirmModal';
import Icon from '@shared/components/ui/Icon';
import LoadError from '@shared/components/ui/LoadError';
import { toast } from '@shared/components/ui/toast-utils';
import { useAuthStore } from '@store';
import CourseCard, { CourseGridLoading } from '../../modules/content/components/CourseCard';
import StandaloneAssignmentModal from '../../modules/content/components/StandaloneAssignmentModal';
import { useAllModules, useDeleteModule } from '../../modules/content/hooks/useContent';
import { coursePath, editCoursePath, menteeLink, newCoursePath } from '../../modules/content/utils/course-paths';
import { courseSummary } from '../../modules/content/utils/lessons';
import { useOwnedNests } from '../../modules/nest/hooks/useNests';

/** A mentor's own courses. For an admin, every course on the platform. */
const MentorCoursesPage = () => {
    const { user } = useAuthStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [assignmentOpen, setAssignmentOpen] = useState(false);
    const [confirm, setConfirm] = useState(null);
    const role = user?.role;
    const isAdmin = role === 'admin';

    const { data, isLoading, error, refetch } = useAllModules({ created_by: isAdmin ? null : user?.id });
    const { data: nestsResponse } = useOwnedNests();
    const nestId = (nestsResponse?.data?.results || nestsResponse?.data || [])[0]?.id;
    const remove = useDeleteModule();

    const courses = [...(data || [])].sort((a, b) => b.created_at.localeCompare(a.created_at)); // newest first
    const query = search.trim().toLowerCase();
    const shown = courses.filter((course) => (
        (status === 'all' || course.is_published === (status === 'published'))
        && (!query || `${course.title} ${course.description} ${course.created_by_name}`.toLowerCase().includes(query))
    ));

    const copyLink = async (id) => {
        try {
            await navigator.clipboard.writeText(menteeLink(id));
            toast.success('Link copied. Mentees can open it.');
        } catch {
            toast.error('Could not copy the link.');
        }
    };

    return (
        <DashboardLayout variant={role || 'eagle'}>
            <div className="mx-auto w-full max-w-6xl py-2 sm:py-4">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-2xl font-semibold leading-tight tracking-normal text-foreground">Courses</h1>
                    <div className="flex flex-wrap gap-2">
                        {role === 'eagle' && nestId && (
                            <Button variant="outline" className="h-11" onClick={() => setAssignmentOpen(true)}><Icon name="assignment_add" /> Send assignment</Button>
                        )}
                        <Button asChild className="h-11"><Link to={newCoursePath(role)}><Icon name="add" /> New course</Link></Button>
                    </div>
                </div>

                {courses.length > 0 && (
                    <div className="mb-6 flex flex-wrap gap-3">
                        <Input type="search" aria-label="Search courses" placeholder="Search courses" value={search} onChange={(event) => setSearch(event.target.value)} className="h-11 max-w-xs flex-1 bg-white" />
                        <select aria-label="Show" value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                            <option value="all">All courses</option>
                            <option value="published">Published</option>
                            <option value="draft">Drafts</option>
                        </select>
                    </div>
                )}

                {isLoading ? <CourseGridLoading /> : error ? (
                    <LoadError title="Your courses could not be loaded." detail={error.message} onRetry={refetch} />
                ) : courses.length === 0 ? (
                    <div className="rounded-xl border border-border bg-white px-6 py-16 text-center">
                        <h2 className="text-lg font-semibold">Make your first course</h2>
                        <p className="mx-auto mt-1 max-w-md text-muted-foreground">Put videos, PDFs and links in order, add a quiz if you like, and publish it when it is ready.</p>
                        <Button asChild size="lg" className="mt-6"><Link to={newCoursePath(role)}>New course</Link></Button>
                    </div>
                ) : shown.length === 0 ? (
                    <p className="py-16 text-center text-muted-foreground">No courses match. Change the search or the filter.</p>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {shown.map((course) => (
                            <CourseCard
                                key={course.id}
                                course={course}
                                to={editCoursePath(role, course.id)}
                                corner={(
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline" size="icon-lg" className="bg-white" aria-label={`Options for ${course.title}`}><Icon name="more_vert" /></Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="bg-white">
                                            <DropdownMenuItem asChild><Link to={editCoursePath(role, course.id)}><Icon name="edit" /> Edit</Link></DropdownMenuItem>
                                            <DropdownMenuItem asChild><Link to={coursePath(role, course.id)}><Icon name="visibility" /> Preview</Link></DropdownMenuItem>
                                            {course.is_published && <DropdownMenuItem onSelect={() => copyLink(course.id)}><Icon name="link" /> Copy link for mentees</DropdownMenuItem>}
                                            <DropdownMenuItem
                                                variant="destructive"
                                                onSelect={() => setConfirm({
                                                    title: 'Delete this course?',
                                                    message: `"${course.title}" and its lessons will disappear for everyone. Mentees keep the points they earned.`,
                                                    confirmLabel: 'Delete course',
                                                    onConfirm: () => remove.mutate(course.id),
                                                })}
                                            ><Icon name="delete" /> Delete</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            >
                                <p className="mt-1 text-sm text-muted-foreground">{courseSummary(course)}</p>
                                {isAdmin && <p className="mt-1 truncate text-sm text-muted-foreground">Made by {course.created_by_name}</p>}
                                <p className="mt-auto flex items-center gap-2 pt-4 text-sm text-muted-foreground">
                                    <Badge variant={course.is_published ? 'default' : 'outline'}>{course.is_published ? 'Published' : 'Draft'}</Badge>
                                    <span className="truncate">{course.visibility === 'all_mentees' || !course.nest ? 'All mentees' : course.nest_name}</span>
                                </p>
                            </CourseCard>
                        ))}
                    </div>
                )}
            </div>
            <StandaloneAssignmentModal isOpen={assignmentOpen} onClose={() => setAssignmentOpen(false)} nestId={nestId} />
            <ConfirmModal config={confirm} onClose={() => setConfirm(null)} />
        </DashboardLayout>
    );
};

export default MentorCoursesPage;
