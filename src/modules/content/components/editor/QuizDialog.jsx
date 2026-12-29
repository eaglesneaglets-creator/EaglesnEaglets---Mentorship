import { useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Icon from '@shared/components/ui/Icon';
import { useCreateQuiz, useGetQuiz } from '../../hooks/useModuleQuiz';

const choice = () => ({ question_type: 'mcq', question_text: '', options: ['', ''], correct_option: null });
const reflection = () => ({ question_type: 'descriptive', question_text: '', options: null, correct_option: null });

const problemOf = (questions) => {
    if (!questions.length) return 'Add at least one question.';
    for (const [index, question] of questions.entries()) {
        if (!question.question_text.trim()) return `Write question ${index + 1}.`;
        if (question.question_type !== 'mcq') continue;
        if (question.options.some((option) => !option.trim())) return `Fill in or remove the empty answers of question ${index + 1}.`;
        if (question.correct_option === null) return `Mark the right answer of question ${index + 1}.`;
    }
    return '';
};

const QuestionEditor = ({ question, number, onChange, onRemove }) => {
    const { options, correct_option: correct } = question;
    const removeOption = (index) => onChange({
        ...question,
        options: options.filter((_, i) => i !== index),
        correct_option: correct === index ? null : correct > index ? correct - 1 : correct,
    });
    return (
        <fieldset className="rounded-lg border border-border p-4">
            <legend className="sr-only">Question {number}</legend>
            <div className="flex items-center justify-between">
                <Label htmlFor={`question-${number}`}>Question {number}{options ? '' : ' (reflection, no score)'}</Label>
                <Button type="button" variant="ghost" size="icon" onClick={onRemove} aria-label={`Remove question ${number}`}><Icon name="delete" /></Button>
            </div>
            <Textarea id={`question-${number}`} rows={2} value={question.question_text} onChange={(event) => onChange({ ...question, question_text: event.target.value })} className="mt-1" />
            {options && (
                <div className="mt-3 space-y-2">
                    <p className="text-sm text-muted-foreground">Select the right answer.</p>
                    {options.map((option, index) => (
                        <div key={index} className="flex items-center gap-2">
                            <input type="radio" name={`right-${number}`} checked={correct === index} onChange={() => onChange({ ...question, correct_option: index })} aria-label={`Answer ${index + 1} is right`} className="size-5 shrink-0 accent-primary" />
                            <Input value={option} aria-label={`Question ${number}, answer ${index + 1}`} placeholder={`Answer ${index + 1}`} onChange={(event) => onChange({ ...question, options: options.map((old, i) => (i === index ? event.target.value : old)) })} className="h-10" />
                            {options.length > 2 && (
                                <Button type="button" variant="ghost" size="icon" onClick={() => removeOption(index)} aria-label={`Remove answer ${index + 1}`}><Icon name="close" /></Button>
                            )}
                        </div>
                    ))}
                    {options.length < 6 && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...question, options: [...options, ''] })}><Icon name="add" /> Add an answer</Button>
                    )}
                </div>
            )}
        </fieldset>
    );
};

QuestionEditor.propTypes = {
    question: PropTypes.object.isRequired,
    number: PropTypes.number.isRequired,
    onChange: PropTypes.func.isRequired,
    onRemove: PropTypes.func.isRequired,
};

const QuizForm = ({ moduleId, quiz, onClose }) => {
    const [form, setForm] = useState({
        title: quiz?.title || 'Quiz',
        pass_score: quiz?.pass_score ?? 60,
        max_attempts: quiz?.max_attempts ?? 3,
        points_value: quiz?.points_value ?? 50,
    });
    const [questions, setQuestions] = useState(() => (quiz?.questions?.length
        ? quiz.questions.map((q) => ({
            question_type: q.question_type,
            question_text: q.question_text,
            options: q.question_type === 'mcq' ? q.options : null,
            correct_option: q.correct_option ?? null,
        }))
        : [choice()]));
    const [problem, setProblem] = useState('');
    const save = useCreateQuiz(moduleId);

    const submit = (event) => {
        event.preventDefault();
        const found = problemOf(questions);
        setProblem(found);
        if (!found) save.mutate({ ...form, questions }, { onSuccess: onClose });
    };

    const number = (key, label, limits) => (
        <div className="space-y-2">
            <Label htmlFor={`quiz-${key}`}>{label}</Label>
            <Input id={`quiz-${key}`} type="number" inputMode="numeric" required {...limits} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value === '' ? '' : Number(event.target.value) })} className="h-11" />
        </div>
    );

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="quiz-title">Quiz title</Label>
                <Input id="quiz-title" required maxLength={200} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="h-11" />
            </div>
            <div className="grid grid-cols-3 items-end gap-3">
                {number('pass_score', 'Pass at (%)', { min: 1, max: 100 })}
                {number('max_attempts', 'Tries', { min: 1, max: 20 })}
                {number('points_value', 'Points', { min: 0 })}
            </div>
            {questions.map((question, index) => (
                <QuestionEditor
                    key={index}
                    question={question}
                    number={index + 1}
                    onChange={(next) => { setQuestions((old) => old.map((q, i) => (i === index ? next : q))); setProblem(''); }}
                    onRemove={() => setQuestions((old) => old.filter((_, i) => i !== index))}
                />
            ))}
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => setQuestions((old) => [...old, choice()])}><Icon name="add" /> Multiple choice</Button>
                <Button type="button" variant="outline" onClick={() => setQuestions((old) => [...old, reflection()])}><Icon name="add" /> Reflection</Button>
            </div>
            {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}
            <DialogFooter>
                <Button type="button" variant="outline" className="h-11" onClick={onClose}>Cancel</Button>
                <Button type="submit" className="h-11" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save quiz'}</Button>
            </DialogFooter>
        </form>
    );
};

QuizForm.propTypes = {
    moduleId: PropTypes.string.isRequired,
    quiz: PropTypes.object,
    onClose: PropTypes.func.isRequired,
};

const QuizDialog = ({ open, onClose, moduleId, hasQuiz }) => {
    const { data, isError, isFetching } = useGetQuiz(moduleId, { enabled: open && hasQuiz });
    const ready = !hasQuiz || (data?.data && !isFetching);
    return (
        <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto bg-white sm:max-w-2xl" onInteractOutside={(event) => event.preventDefault()}>
                <DialogHeader>
                    <DialogTitle>{hasQuiz ? 'Edit quiz' : 'Add a quiz'}</DialogTitle>
                    <DialogDescription>Mentees take it after the lessons and must pass it to finish the course.</DialogDescription>
                </DialogHeader>
                {ready ? <QuizForm moduleId={moduleId} quiz={hasQuiz ? data.data : null} onClose={onClose} />
                    : <p role="status" className="py-8 text-center text-muted-foreground">{isError ? 'The quiz could not be loaded. Close this window and try again.' : 'Loading the quiz…'}</p>}
            </DialogContent>
        </Dialog>
    );
};

QuizDialog.propTypes = {
    open: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    moduleId: PropTypes.string.isRequired,
    hasQuiz: PropTypes.bool,
};

export default QuizDialog;
