import PropTypes from 'prop-types';
import { cn } from '@/lib/utils';
import Icon from '@shared/components/ui/Icon';

/**
 * The path through a course: one stop per lesson, joined by a line that turns
 * green as far as the mentee has come.
 *
 * stops: [{ id, title, meta, state: 'done' | 'open' | 'locked' | 'plain', icon }]
 */
const LessonTrail = ({ stops, currentId, onSelect }) => (
    <ol className="px-3 py-3">
        {stops.map((stop, index) => {
            const current = stop.id === currentId;
            const done = stop.state === 'done';
            const locked = stop.state === 'locked';
            return (
                <li key={stop.id} className="relative">
                    {index < stops.length - 1 && (
                        <span
                            aria-hidden
                            className={cn(
                                'absolute left-[27px] top-9 -bottom-4 w-0.5 transition-colors duration-500 motion-reduce:transition-none',
                                done ? 'bg-primary' : 'bg-stone-200',
                            )}
                        />
                    )}
                    <button
                        type="button"
                        onClick={() => onSelect(stop.id)}
                        disabled={locked}
                        aria-current={current ? 'step' : undefined}
                        className={cn(
                            'relative flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                            current ? 'bg-accent' : 'enabled:hover:bg-muted',
                            locked && 'cursor-not-allowed',
                        )}
                    >
                        <span
                            className={cn(
                                'relative z-10 mt-0.5 flex size-[26px] shrink-0 items-center justify-center rounded-full border-2 text-[13px]',
                                done && 'border-primary bg-primary text-white',
                                !done && current && 'border-primary bg-white text-primary',
                                !done && !current && 'border-stone-300 bg-white text-stone-500',
                                locked && 'border-stone-200 bg-stone-100',
                            )}
                        >
                            <Icon name={done ? 'check' : locked ? 'lock' : stop.icon} strokeWidth={done ? 3 : 2} />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span
                                className={cn(
                                    'line-clamp-2 text-sm leading-snug',
                                    current ? 'font-semibold text-accent-foreground' : 'font-medium text-foreground',
                                    locked && 'text-muted-foreground',
                                )}
                            >
                                {stop.title}
                            </span>
                            <span className="mt-0.5 block text-[13px] text-muted-foreground">
                                {stop.meta}
                                {done && <span className="sr-only">, done</span>}
                                {locked && <span className="sr-only">, locked until the lessons before it are done</span>}
                            </span>
                        </span>
                    </button>
                </li>
            );
        })}
    </ol>
);

LessonTrail.propTypes = {
    stops: PropTypes.arrayOf(PropTypes.object).isRequired,
    currentId: PropTypes.string,
    onSelect: PropTypes.func.isRequired,
};

export default LessonTrail;
