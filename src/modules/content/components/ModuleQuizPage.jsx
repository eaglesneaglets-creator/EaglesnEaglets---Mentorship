import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@shared/components/layout/DashboardLayout';
import Icon from '@shared/components/ui/Icon';
import LoadError from '@shared/components/ui/LoadError';
import { useAuthStore } from '@store';
import { useModuleDetail } from '../hooks/useContent';
import { useGetQuiz, useSubmitAttempt } from '../hooks/useModuleQuiz';
import { coursePath } from '../utils/course-paths';
import { plural } from '../utils/lessons';

const Question = ({ question, number, answer, onChange }) => {
    const name = `question-${question.id}`;
    if (question.question_type !== 'mcq') {
        return (
            <div className="rounded-lg border border-border bg-white p-5">
                <label htmlFor={name} className="font-semibold leading-snug">{number}. {question.question_text}</label>
                <p className="mt-1 text-sm text-muted-foreground">For your own reflection. This does not count for your score.</p>
                <textarea
                    id={name}
                    rows={4}
                    value={answer || ''}
                    onChange={(event) => onChange(event.target.value)}
                    className="mt-3 w-full rounded-lg border border-input px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
            </div>
        );
    }
    return (
        <fieldset className="rounded-lg border border-border bg-white p-5">
            <legend className="sr-only">Question {number}</legend>
            <p className="font-semibold leading-snug">{number}. {question.question_text}</p>
            <div className="mt-3 space-y-2">
                {(question.options || []).map((option, index) => (
                    <label
                        key={index}
                        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-4 py-2.5 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring"
                    >
                        <input
                            type="radio"
                            name={name}
                            checked={answer === index}
                            onChange={() => onChange(index)}
                            className="size-4 shrink-0 accent-primary outline-none"
                        />
                        <span>{option}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
};

Question.propTypes = {
    question: PropTypes.object.isRequired,
    number: PropTypes.number.isRequired,
    answer: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    onChange: PropTypes.func.isRequired,
};

const Result = ({ result, quiz, back, onRetry }) => (
    <div role="status" className={`rounded-lg px-6 py-10 sm:px-10 ${result.passed ? 'bg-primary text-white' : 'border border-border bg-white'}`}>
        <h2 className="text-2xl font-semibold">{result.passed ? 'You passed' : 'Not passed yet'}</h2>
        <p className={`mt-2 ${result.passed ? 'text-primary-100' : 'text-muted-foreground'}`}>
            You scored {result.score}%{result.total_mcq > 0 && `, with ${result.correct_count} of ${result.total_mcq} questions right`}.
            {!result.passed && ` You need ${quiz.pass_score}%.`}
            {!result.passed && (result.attempts_remaining > 0
                ? ` You have ${plural(result.attempts_remaining, 'try', 'tries')} left.`
                : ' You have used all your tries. Ask your mentor for help.')}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
            {!result.passed && result.attempts_remaining > 0 && <Button size="lg" onClick={onRetry}>Try again</Button>}
            <Button size="lg" variant="outline" asChild className={result.passed ? 'border-transparent text-primary' : ''}>
                <Link to={result.passed ? `${back}?lesson=finish` : back}>{result.passed ? 'Continue' : 'Go over the lessons'}</Link>
            </Button>
        </div>
    </div>
);

Result.propTypes = {
    result: PropTypes.object.isRequired,
    quiz: PropTypes.object.isRequired,
    back: PropTypes.string.isRequired,
    onRetry: PropTypes.func.isRequired,
};

const ModuleQuizPage = () => {
    const { moduleId } = useParams();
    const { user } = useAuthStore();
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);
    const [checked, setChecked] = useState(false);

    const { data: courseResponse } = useModuleDetail(moduleId);
    const { data: quizResponse, isLoading, error, refetch } = useGetQuiz(moduleId, { retry: false });
    const submit = useSubmitAttempt(moduleId);

    const course = courseResponse?.data;
    const quiz = quizResponse?.data;
    const questions = quiz?.questions || [];
    const back = coursePath(user?.role, moduleId);
    const triesLeft = quiz ? Math.max(quiz.max_attempts - (quiz.attempts_used || 0), 0) : 0;
    const missing = questions.filter((q) => q.question_type === 'mcq' && answers[q.id] === undefined).length;

    const handleSubmit = (event) => {
        event.preventDefault();
        setChecked(true);
        if (missing) return;
        submit.mutate(answers, {
            onSuccess: (response) => {
                setResult(response.data);
                document.querySelector('main')?.scrollTo?.(0, 0);
            },
        });
    };

    const retry = () => {
        setResult(null);
        setAnswers({});
        setChecked(false);
    };

    const message = (title, text) => (
        <div className="rounded-lg border border-border bg-white p-6">
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-1 text-muted-foreground">{text}</p>
            <Button size="lg" asChild className="mt-5"><Link to={back}>Back to the lessons</Link></Button>
        </div>
    );

    return (
        <DashboardLayout variant={user?.role || 'eaglet'}>
            <div className="mx-auto w-full max-w-2xl py-4 sm:py-6">
                <Link to={back} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary">
                    <Icon name="arrow_back" /> {course?.title || 'Back to the course'}
                </Link>

                {isLoading ? (
                    <div role="status" aria-label="Loading the quiz" className="h-64 animate-pulse rounded-lg bg-stone-200 motion-reduce:animate-none" />
                ) : error && error.status !== 404 ? (
                    <LoadError title="The quiz could not be loaded." detail={error.message} onRetry={refetch} />
                ) : !quiz ? (
                    message('This course has no quiz', 'You can finish it with the lessons alone.')
                ) : result ? (
                    <Result result={result} quiz={quiz} back={back} onRetry={retry} />
                ) : (
                    <>
                        <h1 className="text-2xl font-semibold tracking-normal text-balance">{quiz.title}</h1>
                        <p className="mb-6 mt-1 text-muted-foreground">
                            {plural(questions.length, 'question')}. You need {quiz.pass_score}% to pass and have {plural(triesLeft, 'try', 'tries')} left.
                        </p>
                        {course?.quiz?.passed ? message('You already passed this quiz', 'There is nothing more to do here.')
                            : triesLeft === 0 ? message('No tries left', 'You have used all your tries. Ask your mentor for help.')
                                : course?.quiz && !course.quiz.open ? message('The quiz is not open yet', 'It opens when you are at least halfway through every lesson.')
                                    : (
                                        <form onSubmit={handleSubmit} className="space-y-4">
                                            {questions.map((question, index) => (
                                                <Question
                                                    key={question.id}
                                                    question={question}
                                                    number={index + 1}
                                                    answer={answers[question.id]}
                                                    onChange={(value) => setAnswers((old) => ({ ...old, [question.id]: value }))}
                                                />
                                            ))}
                                            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                                                {checked && missing > 0 && (
                                                    <p role="alert" className="text-sm font-medium text-destructive">
                                                        {plural(missing, 'question')} still {missing === 1 ? 'needs' : 'need'} an answer.
                                                    </p>
                                                )}
                                                <Button type="submit" size="lg" className="h-11 px-6" disabled={submit.isPending}>
                                                    {submit.isPending ? 'Sending…' : 'Send answers'}
                                                </Button>
                                            </div>
                                        </form>
                                    )}
                    </>
                )}
            </div>
        </DashboardLayout>
    );
};

export default ModuleQuizPage;
