import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { formatTime } from '../../utils/lessons';

const SAVE_EVERY = 15; // seconds of playback

/** Plays an uploaded video, picks up where the mentee stopped and reports how far they are. */
const LessonVideo = ({ src, poster, title, startAt = 0, onProgress, onEnded, onError }) => {
    const videoRef = useRef(null);
    const savedAt = useRef(startAt);
    const [resumedAt, setResumedAt] = useState(0);

    const save = useCallback(() => {
        const video = videoRef.current;
        // `ended` reports the finish itself.
        if (!video?.duration || video.ended || Math.abs(video.currentTime - savedAt.current) < 2) return;
        savedAt.current = video.currentTime;
        onProgress?.(Math.min((video.currentTime / video.duration) * 100, 99), Math.floor(video.currentTime));
    }, [onProgress]);

    // Also save when the tab is hidden or the mentee leaves the lesson.
    const latestSave = useRef(save);
    useEffect(() => { latestSave.current = save; }, [save]);
    useEffect(() => {
        const video = videoRef.current;
        const onHide = () => { if (document.visibilityState === 'hidden') latestSave.current(); };
        document.addEventListener('visibilitychange', onHide);
        return () => {
            document.removeEventListener('visibilitychange', onHide);
            videoRef.current = video; // React clears the ref first
            latestSave.current();
            videoRef.current = null;
        };
    }, []);

    const resume = () => {
        const video = videoRef.current;
        if (startAt > 10 && startAt < video.duration - 10) {
            video.currentTime = startAt;
            setResumedAt(startAt);
        }
    };

    const startOver = () => {
        videoRef.current.currentTime = 0;
        setResumedAt(0);
        videoRef.current.play();
    };

    return (
        <div>
            <video
                ref={videoRef}
                src={src}
                poster={poster || undefined}
                aria-label={title}
                controls
                controlsList="nodownload"
                playsInline
                preload="metadata"
                className="block aspect-video max-h-[70dvh] w-full rounded-lg bg-black object-contain"
                onLoadedMetadata={resume}
                onTimeUpdate={() => {
                    if (Math.abs(videoRef.current.currentTime - savedAt.current) >= SAVE_EVERY) save();
                }}
                onPause={save}
                onEnded={() => onEnded?.(Math.floor(videoRef.current.duration || 0))}
                onError={onError}
            />
            {resumedAt > 0 && (
                <p className="mt-3 text-sm text-muted-foreground">
                    Picked up where you stopped, at {formatTime(resumedAt)}.{' '}
                    <button type="button" onClick={startOver} className="font-medium text-primary underline-offset-4 hover:underline">
                        Start from the beginning
                    </button>
                </p>
            )}
        </div>
    );
};

LessonVideo.propTypes = {
    src: PropTypes.string.isRequired,
    poster: PropTypes.string,
    title: PropTypes.string,
    startAt: PropTypes.number,
    onProgress: PropTypes.func,
    onEnded: PropTypes.func,
    onError: PropTypes.func,
};

export default LessonVideo;
