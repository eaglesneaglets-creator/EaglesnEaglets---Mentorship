import { useState } from 'react';
import { toast } from '@shared/components/ui/toast-utils';
import { ConfirmModal } from '@shared/components/ui/ConfirmModal';
import Modal from '@shared/components/ui/Modal';
import Icon from '@shared/components/ui/Icon';
import { sanitizeUrl } from '@shared/utils/sanitize';
import {
    useAttendEvent, useCancelEvent, useNestEvents, useSaveEvent,
} from '../hooks/useNests';

const PREVIEW_COUNT = 3;
const EVENT_TYPES = { session: 'Session', workshop: 'Workshop', meeting: 'Meeting' };
const ATTENDANCE_OPENS_MS = 15 * 60 * 1000;
const FIELD = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

/** ISO time → the local "YYYY-MM-DDTHH:mm" a datetime-local input needs. */
const toLocalInput = (iso) => {
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const Field = ({ label, children }) => (
    <label className="block space-y-1.5">
        <span className="text-sm font-semibold text-slate-700">{label}</span>
        {children}
    </label>
);

const EventForm = ({ nestId, event, onClose }) => {
    const save = useSaveEvent(nestId);
    const [form, setForm] = useState({
        title: event?.title ?? '',
        event_date: event ? toLocalInput(event.event_date) : '',
        event_type: event?.event_type ?? 'session',
        meeting_link: event?.meeting_link ?? '',
        description: event?.description ?? '',
    });
    const set = (name) => (e) => setForm((old) => ({ ...old, [name]: e.target.value }));

    const submit = (e) => {
        e.preventDefault();
        const moved = !event || form.event_date !== toLocalInput(event.event_date);
        const { event_date, ...data } = form;
        if (moved) data.event_date = new Date(event_date).toISOString();
        save.mutate({ id: event?.id, data }, {
            onSuccess: () => {
                toast.success(event ? 'Event updated.' : 'Event created. Your mentees have been notified.');
                onClose();
            },
            onError: (err) => toast.error(err.message || 'Could not save the event.'),
        });
    };

    return (
        <Modal isOpen onClose={onClose}>
            <Modal.Header onClose={onClose}>{event ? 'Edit event' : 'New event'}</Modal.Header>
            <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
                <Modal.Body className="space-y-4">
                    <Field label="Title">
                        <input required maxLength={200} value={form.title} onChange={set('title')} className={FIELD} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Date and time">
                            <input required type="datetime-local" value={form.event_date} onChange={set('event_date')} className={FIELD} />
                        </Field>
                        <Field label="Type">
                            <select value={form.event_type} onChange={set('event_type')} className={FIELD}>
                                {Object.entries(EVENT_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </Field>
                    </div>
                    <Field label="Meeting link (optional)">
                        <input type="url" placeholder="https://" value={form.meeting_link} onChange={set('meeting_link')} className={FIELD} />
                    </Field>
                    <Field label="Details (optional)">
                        <textarea rows={3} value={form.description} onChange={set('description')} className={FIELD} />
                    </Field>
                </Modal.Body>
                <Modal.Footer>
                    <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
                    <button type="submit" disabled={save.isPending} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50">
                        {save.isPending ? 'Saving…' : 'Save event'}
                    </button>
                </Modal.Footer>
            </form>
        </Modal>
    );
};

const EventRow = ({ event, nestId, isOwner, onEdit, onCancel }) => {
    const attend = useAttendEvent(nestId);
    const [now] = useState(() => Date.now());
    const date = new Date(event.event_date);
    const canAttend = !isOwner && now >= date.getTime() - ATTENDANCE_OPENS_MS;
    const link = sanitizeUrl(event.meeting_link);

    return (
        <li className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-red-100 bg-red-50">
                <span className="text-[9px] font-bold uppercase leading-none text-red-500">
                    {date.toLocaleString('en-US', { month: 'short' })}
                </span>
                <span className="text-base font-bold leading-none text-red-600">{date.getDate()}</span>
            </div>
            <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-slate-900">{event.title}</p>
                <p className="text-xs text-slate-500">
                    {EVENT_TYPES[event.event_type]} · {date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </p>
                {event.description && <p className="mt-1 whitespace-pre-line break-words text-xs text-slate-500">{event.description}</p>}
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-semibold">
                    {link && (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                            <Icon name='videocam' className='text-sm' /> Join online
                        </a>
                    )}
                    {canAttend && (event.attended_by_me ? (
                        <span className="text-emerald-700">Attended</span>
                    ) : (
                        <button
                            type="button"
                            disabled={attend.isPending}
                            onClick={() => attend.mutate(event.id, {
                                onSuccess: () => toast.success('Attendance recorded.'),
                                onError: (err) => toast.error(err.message || 'Could not record attendance.'),
                            })}
                            className="text-primary hover:underline disabled:opacity-50"
                        >
                            I attended
                        </button>
                    ))}
                    {isOwner && (
                        <>
                            <button type="button" onClick={() => onEdit(event)} className="text-slate-600 hover:underline">Edit</button>
                            <button type="button" onClick={() => onCancel(event)} className="text-red-600 hover:underline">Cancel event</button>
                        </>
                    )}
                </div>
            </div>
        </li>
    );
};

/** Upcoming events. The mentor who owns the nest can create, change and cancel them. */
const NestEvents = ({ nestId, isOwner = false }) => {
    const { data, isLoading } = useNestEvents(nestId);
    const cancel = useCancelEvent(nestId);
    const [showAll, setShowAll] = useState(false);
    const [editing, setEditing] = useState(null); // {} = a new event
    const [confirm, setConfirm] = useState(null);
    const events = data?.data || [];

    if (!isOwner && !events.length) return null;

    const askToCancel = (event) => setConfirm({
        title: 'Cancel this event?',
        message: `"${event.title}" will be removed and your mentees will be told.`,
        confirmLabel: 'Cancel event',
        onConfirm: () => cancel.mutate(event.id, {
            onSuccess: () => toast.success('Event cancelled.'),
            onError: (err) => toast.error(err.message || 'Could not cancel the event.'),
        }),
    });

    return (
        <section aria-label="Upcoming events" className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Upcoming Events</h3>
                {isOwner && (
                    <button type="button" onClick={() => setEditing({})} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        <Icon name='add' className='text-sm' /> New event
                    </button>
                )}
            </div>
            {events.length === 0 && !isLoading && (
                <p className="text-sm text-slate-500">No events planned yet.</p>
            )}
            <ul className="space-y-4">
                {(showAll ? events : events.slice(0, PREVIEW_COUNT)).map((event) => (
                    <EventRow key={event.id} event={event} nestId={nestId} isOwner={isOwner} onEdit={setEditing} onCancel={askToCancel} />
                ))}
            </ul>
            {events.length > PREVIEW_COUNT && (
                <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-4 w-full border-t border-slate-100 pt-3 text-xs font-semibold text-primary hover:underline">
                    {showAll ? 'Show fewer' : `View all ${events.length} events`}
                </button>
            )}
            {editing && <EventForm nestId={nestId} event={editing.id ? editing : null} onClose={() => setEditing(null)} />}
            <ConfirmModal config={confirm} onClose={() => setConfirm(null)} />
        </section>
    );
};

export default NestEvents;
