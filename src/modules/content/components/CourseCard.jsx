import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { cn } from '@/lib/utils';
import Icon from '@shared/components/ui/Icon';
import { sanitizeImageUrl } from '@shared/utils/sanitize';
import { courseSummary, nextStep, plural } from '../utils/lessons';

/** One segment per lesson, green as far as the mentee has come. */
export const CourseSteps = ({ done, total, className }) => (
    <div className={cn('flex gap-1', className)} aria-hidden>
        {total > 12 ? (
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                <span className="block h-full bg-primary" style={{ width: `${(done / total) * 100}%` }} />
            </span>
        ) : Array.from({ length: total }, (_, index) => (
            <span key={index} className={cn('h-1.5 flex-1 rounded-full', index < done ? 'bg-primary' : 'bg-stone-200')} />
        ))}
    </div>
);

CourseSteps.propTypes = { done: PropTypes.number.isRequired, total: PropTypes.number.isRequired, className: PropTypes.string };

/**
 * A course in a list. The whole card opens `to`; `corner` holds a badge or menu
 * and `children` the lines under the title.
 */
const CourseCard = ({ course, to, corner, children }) => {
    const cover = sanitizeImageUrl(course.thumbnail_url);
    return (
        <article className="group relative flex flex-col rounded-xl border border-border bg-white transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-primary">
            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-t-[11px] bg-accent">
                {cover
                    ? <img src={cover} alt="" loading="lazy" decoding="async" className="size-full object-cover object-top" />
                    : <Icon name="menu_book" className="text-4xl text-primary/50" />}
            </div>
            {corner && <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">{corner}</div>}
            <div className="flex flex-1 flex-col p-4">
                <h3 className="line-clamp-2 font-semibold leading-snug tracking-normal">
                    <Link to={to} className="outline-none after:absolute after:inset-0 after:rounded-xl">{course.title}</Link>
                </h3>
                {children}
            </div>
        </article>
    );
};

CourseCard.propTypes = {
    course: PropTypes.object.isRequired,
    to: PropTypes.string.isRequired,
    corner: PropTypes.node,
    children: PropTypes.node,
};

/** The card a mentee sees, with their own progress. */
export const LearnerCourseCard = ({ course, to }) => (
    <CourseCard course={course} to={to}>
        <p className="mt-1 text-sm text-muted-foreground">{course.created_by_name}</p>
        <div className="mt-auto pt-4">
            <CourseSteps done={course.lessons_done} total={course.item_count} />
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">
                    {course.status === 'completed' ? 'Finished' : course.status === 'not_started' ? courseSummary(course)
                        : `${course.lessons_done} of ${plural(course.item_count, 'lesson')} done`}
                </span>
                <span aria-hidden className="font-semibold text-primary group-hover:underline">{nextStep(course)}</span>
            </div>
        </div>
    </CourseCard>
);

LearnerCourseCard.propTypes = { course: PropTypes.object.isRequired, to: PropTypes.string.isRequired };

export const CourseGridLoading = () => (
    <div role="status" aria-label="Loading courses" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((key) => <div key={key} className="h-72 animate-pulse rounded-xl bg-stone-200 motion-reduce:animate-none" />)}
    </div>
);

export default CourseCard;
