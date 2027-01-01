import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Button } from '@/components/ui/button';
import Icon from '@shared/components/ui/Icon';
import { coursesPath, quizPath } from '../../utils/course-paths';
import { allRequiredDone, plural } from '../../utils/lessons';

/** The last stop of a course: what is left, the quiz, or a well done. */
const FinishPanel = ({ course, onOpenLesson }) => {
    const { quiz, items } = course;
    const lessonsDone = allRequiredDone(items);
    const finished = lessonsDone && (!quiz || quiz.passed);
    const next = items.find((item) => item.is_required !== false && item.progress?.status !== 'completed');

    if (finished) {
        return (
            <div className="rounded-lg bg-primary px-6 py-10 text-white sm:px-10">
                <Icon name="task_alt" className="text-4xl" />
                <h2 className="mt-4 text-2xl font-semibold text-balance">You finished {course.title}</h2>
                <p className="mt-2 max-w-prose text-primary-100">
                    {plural(items.length, 'lesson')} {items.length === 1 ? 'is' : 'are'} behind you
                    {quiz ? ' and you passed the quiz' : ''}
                    {course.points_value > 0 ? `. That earned you ${plural(course.points_value, 'point')}.` : '.'}
                    {' '}You can come back to any lesson whenever you like.
                </p>
                <Button size="lg" variant="outline" asChild className="mt-6 border-transparent text-primary">
                    <Link to={coursesPath('eaglet')}>Back to Learning</Link>
                </Button>
            </div>
        );
    }

    if (!quiz) {
        return (
            <div className="rounded-lg border border-border bg-white p-6">
                <h2 className="text-xl font-semibold">Almost there</h2>
                <p className="mt-1 text-muted-foreground">Finish the lessons you skipped to complete this course.</p>
                {next && <Button size="lg" className="mt-5" onClick={() => onOpenLesson(next.id)}>Continue with {next.title}</Button>}
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-border bg-white p-6 sm:p-8">
            <h2 className="text-xl font-semibold">{quiz.title}</h2>
            <p className="mt-1 max-w-prose text-muted-foreground">
                {quiz.passed
                    ? 'You passed this quiz. Finish the remaining lessons to complete the course.'
                    : 'Pass this quiz to complete the course.'}
            </p>
            <dl className="mt-5 grid max-w-md grid-cols-3 gap-4 text-sm">
                {[['Questions', quiz.question_count], ['Needed to pass', `${quiz.pass_score}%`], ['Tries left', quiz.attempts_left]].map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="text-lg font-semibold tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="mt-6">
                {quiz.passed ? (
                    next && <Button size="lg" onClick={() => onOpenLesson(next.id)}>Continue with {next.title}</Button>
                ) : quiz.attempts_left === 0 ? (
                    <p className="text-sm">You have used all your tries. Ask your mentor for help.</p>
                ) : quiz.open ? (
                    <Button size="lg" asChild><Link to={quizPath(course.id)}>Take the quiz</Link></Button>
                ) : (
                    <p className="text-sm text-muted-foreground">The quiz opens when you are at least halfway through every lesson.</p>
                )}
            </div>
        </div>
    );
};

FinishPanel.propTypes = {
    course: PropTypes.object.isRequired,
    onOpenLesson: PropTypes.func.isRequired,
};

export default FinishPanel;
