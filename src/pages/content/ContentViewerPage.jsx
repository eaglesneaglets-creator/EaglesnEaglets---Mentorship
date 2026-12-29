import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLayout from '../../shared/components/layout/DashboardLayout';
import { useAuthStore } from '@store';
import { useModuleDetail, useModuleItems, useUpdateProgress, useContentProgressList } from '../../modules/content/hooks/useContent';
import { toast } from '@shared/components/ui/toast-utils';
import DocumentViewer from '../../shared/components/visual/DocumentViewer';
import { sanitizeUrl } from '../../shared/utils/sanitize';
import Avatar from '../../shared/components/ui/Avatar';

import Icon from '@shared/components/ui/Icon';

const TYPE_CONFIG = {
    video: { icon: 'play_circle', color: 'emerald', label: 'Video' },
    document: { icon: 'description', color: 'emerald', label: 'Document' },
    reading: { icon: 'menu_book', color: 'emerald', label: 'Reading' },
    quiz: { icon: 'quiz', color: 'emerald', label: 'Quiz' },
};

/**
 * Detect external video providers whose URLs can't be played in a native
 * <video> tag (they block via X-Frame-Options or aren't raw media).
 * Returns an embed URL or null if the URL isn't an embeddable provider.
 */
const toExternalEmbed = (url) => {
    if (!url || typeof url !== 'string') return null;
    // YouTube — covers: youtu.be/X, (www|m).youtube.com/watch?v=X[&…],
    // /embed/X, /shorts/X, /v/X, /live/X. Captures 11-char video ID first;
    // anything after `&`, `?` or `/` is ignored.
    const yt = url.match(
        /(?:youtu\.be\/|(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/|v\/|live\/))([A-Za-z0-9_-]{11})/,
    );
    if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1&playsinline=1`;
    // Vimeo — vimeo.com/{id} or vimeo.com/video/{id} or player.vimeo.com/video/{id}
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
    return null;
};


const ContentViewerPage = () => {
    const { moduleId } = useParams();
    const { user } = useAuthStore();

    const videoRef = useRef(null);
    const { mutate: updateProgress } = useUpdateProgress();

    const [activeItemId, setActiveItemId] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [, setProgressPercentage] = useState(0);
    const [lastSyncTime, setLastSyncTime] = useState(0);
    const [isSaving, setIsSaving] = useState(false);

    const { data: moduleResponse, isLoading: moduleLoading } = useModuleDetail(moduleId);
    const { data: itemsResponse, isLoading: itemsLoading } = useModuleItems(moduleId);
    // Per-item rows (not the dashboard summary) — we need individual
    // content_item IDs + status to drive the sidebar locks + progress bar.
    const { data: progressResponse } = useContentProgressList();

    const moduleData = moduleResponse?.data || moduleResponse || {};
    const items = useMemo(() => itemsResponse?.data?.data || itemsResponse?.data || [], [itemsResponse]);

    // Scope completedItems to THIS module's items. The list endpoint returns
    // every progress row the user has across the platform; if 4 of those land
    // against a 3-item module we'd render 133%. Intersect with current items.
    const moduleItemIds = useMemo(
        () => new Set(items.map(i => i.id)),
        [items],
    );
    const completedItems = useMemo(() => {
        const records = progressResponse?.data || progressResponse?.results || [];
        if (!Array.isArray(records)) return new Set();
        return new Set(
            records
                .filter(r => r.status === 'completed' || r.progress_percentage >= 100)
                .map(r => r.content_item?.id ?? r.content_item)
                .filter(id => id && moduleItemIds.has(id)),
        );
    }, [progressResponse, moduleItemIds]);

    const effectiveItemId = activeItemId ?? items[0]?.id ?? null;

    const activeItem = items.find(i => i.id === effectiveItemId) || null;
    const activeIndex = items.findIndex(i => i.id === effectiveItemId);
    const hasPrev = activeIndex > 0;
    const hasNext = activeIndex < items.length - 1;

    /**
     * Sequential lock: item at index N is unlocked iff item N-1 is completed.
     * First item always unlocked. Mentors/admins bypass the lock entirely
     * since they're authoring, not learning.
     */
    const isAuthor = user?.role === 'eagle' || user?.role === 'admin';
    const isItemUnlocked = useCallback((idx) => {
        if (isAuthor) return true;
        if (idx <= 0) return true;
        const prev = items[idx - 1];
        return prev ? completedItems.has(prev.id) : false;
    }, [items, completedItems, isAuthor]);

    const nextIsUnlocked = isItemUnlocked(activeIndex + 1);

    // Progress sync (throttled)
    const syncProgressToServer = useCallback(
        (percent, duration, force = false) => {
            const now = Date.now();
            if (force || now - lastSyncTime > 5000) {
                if (activeItem?.id) {
                    updateProgress({
                        itemId: activeItem.id,
                        data: {
                            progress_percentage: percent,
                            watch_duration_seconds: duration,
                        },
                    });
                    setLastSyncTime(now);
                }
            }
        },
        [activeItem, updateProgress, lastSyncTime]
    );

    const handleTimeUpdate = () => {
        if (!videoRef.current) return;
        const video = videoRef.current;
        if (video.duration) {
            const currentProgress = (video.currentTime / video.duration) * 100;
            setProgressPercentage(currentProgress);
            syncProgressToServer(currentProgress, Math.floor(video.currentTime));
        }
    };

    const handleVideoEnded = () => {
        setProgressPercentage(100);
        syncProgressToServer(100, Math.floor(videoRef.current?.duration || 0), true);
        toast.success("Lesson completed!", { icon: '✅' });
    };

    // Mentees open modules under their own path, whoever shares the link.
    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(`${window.location.origin}/eaglet/assignments/${moduleId}`);
            toast.success('Link for mentees copied.');
        } catch {
            toast.error('Could not copy the link.');
        }
    };

    const handleMarkComplete = () => {
        if (!activeItem?.id) return;
        setIsSaving(true);
        updateProgress(
            { itemId: activeItem.id, data: { progress_percentage: 100, watch_duration_seconds: 0 } },
            {
                // useUpdateProgress reports failures itself.
                onSuccess: () => {
                    setProgressPercentage(100);
                    toast.success("Activity marked as complete!");
                },
                onSettled: () => setIsSaving(false),
            },
        );
    };

    // Reset progress when switching items
    const [prevEffectiveItemId, setPrevEffectiveItemId] = useState(effectiveItemId);
    if (prevEffectiveItemId !== effectiveItemId) {
        setPrevEffectiveItemId(effectiveItemId);
        setProgressPercentage(0);
        setLastSyncTime(0);
        setIsSaving(false);
    }

    // Cleanup scroll
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = 'unset'; };
    }, []);

    const goToItem = (direction) => {
        const nextIndex = direction === 'next' ? activeIndex + 1 : activeIndex - 1;
        if (nextIndex < 0 || nextIndex >= items.length) return;
        if (direction === 'next' && !isItemUnlocked(nextIndex)) {
            toast.error('Complete the current lesson first.');
            return;
        }
        setActiveItemId(items[nextIndex].id);
    };

    const isLoading = moduleLoading || itemsLoading;
    const isCompleted = (itemId) => completedItems.has(itemId);
    const overallProgress = Math.round((completedItems.size / Math.max(items.length, 1)) * 100);

    return (
        <DashboardLayout
            variant={user?.role === 'eagle' ? 'eagle' : 'eaglet'}
            hideHeader
            fullWidth
            noPadding
            fullHeight
        >
            <div className="flex flex-col h-full overflow-hidden bg-white">


                {/* 1. Header Area: LMS Style */}
                <header className="shrink-0 h-16 md:h-20 bg-white/90 backdrop-blur-xl border-b border-slate-200 z-30 px-3 sm:px-6">

                    <div className="h-full max-w-[2000px] mx-auto flex items-center justify-between gap-3 sm:gap-8">
                        {/* Title Info */}
                        <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
                            <Link
                                to={user?.role === 'eagle' ? '/eagle/content' : '/eaglet/assignments'}
                                className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0 rounded-xl bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-emerald-500 hover:text-white transition-all duration-300 border border-slate-100"
                            >
                                <Icon name='close' className='text-[20px] sm:text-[22px]' />
                            </Link>
                            <div className="min-w-0 flex-1">
                                <h1 className="text-sm sm:text-base md:text-lg font-black text-slate-900 truncate tracking-tight">
                                    {moduleData.title || 'Loading Module...'}
                                </h1>
                                <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest truncate">
                                    {moduleData.nest_name || 'Personal Growth'} · Chapter {activeIndex + 1}
                                </p>
                            </div>
                        </div>

                        {/* Global Progress — hidden on small screens */}
                        <div className="hidden md:flex flex-1 max-w-xs lg:max-w-md items-center gap-6">
                            <div className="flex-1">
                                <div className="flex items-center justify-between mb-1.5 px-1">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Course Progress</span>
                                    <span className="text-[10px] font-black text-emerald-500 uppercase">{overallProgress}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${overallProgress}%` }}
                                        className="h-full bg-emerald-500 rounded-full"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
                            {/* Sidebar toggle — shown on all screens */}
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                title={sidebarOpen ? 'Hide course content' : 'Show course content'}
                                aria-label={sidebarOpen ? 'Hide course content' : 'Show course content'}
                                aria-expanded={sidebarOpen}
                                aria-controls="course-content-sidebar"
                                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-all border border-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                            >
                                <Icon name={sidebarOpen ? 'menu_open' : 'menu'} className='text-[20px]' />
                            </button>
                            <button
                                type="button"
                                onClick={copyLink}
                                title="Copy link for mentees"
                                aria-label="Copy link for mentees"
                                className="flex w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-50 items-center justify-center text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-all border border-slate-100"
                            >
                                <Icon name='share' className='text-[20px]' />
                            </button>
                        </div>

                    </div>
                </header>

                <div className="flex-1 flex overflow-hidden relative">
                    {/* 2. Main content area */}
                    <main className="flex-1 flex flex-col relative overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-8 custom-scrollbar">
                            <div className="max-w-[1200px] mx-auto h-full flex flex-col">

                                <AnimatePresence mode="wait">
                                    {isLoading ? (
                                        <motion.div
                                            key="loading"
                                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                            className="flex-1 flex flex-col items-center justify-center"
                                        >
                                            <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
                                            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Initializing Content...</p>
                                        </motion.div>
                                    ) : activeItem ? (
                                        <motion.div
                                            key={activeItem.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            className="flex-1 flex flex-col"
                                        >
                                            {/* Viewer Container */}
                                            <div className="relative aspect-video w-full rounded-2xl md:rounded-3xl overflow-hidden bg-slate-50 shadow-2xl shadow-emerald-500/5 mb-6 md:mb-10 border border-slate-200">

                                                {(() => {
                                                    // 1. Any YouTube/Vimeo URL → iframe, regardless
                                                    //    of how the mentor classified the item.
                                                    //    Native <video> can't load those (X-Frame-Options).
                                                    // 2. Other URLs + content_type='video' → native <video>.
                                                    // 3. Everything else → DocumentViewer (PDF/image).
                                                    const embedUrl = toExternalEmbed(activeItem.file_url);
                                                    if (embedUrl) {
                                                        return (
                                                            <iframe
                                                                key={activeItem.id}
                                                                src={embedUrl}
                                                                title={activeItem.title}
                                                                className="w-full h-full"
                                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                                allowFullScreen
                                                            />
                                                        );
                                                    }
                                                    if (activeItem.content_type === 'video') {
                                                        return (
                                                            <video
                                                                ref={videoRef}
                                                                key={activeItem.id}
                                                                src={sanitizeUrl(activeItem.file_url)}
                                                                controls
                                                                className="w-full h-full object-contain"
                                                                onTimeUpdate={handleTimeUpdate}
                                                                onEnded={handleVideoEnded}
                                                                controlsList="nodownload"
                                                                playsInline
                                                                preload="metadata"
                                                            />
                                                        );
                                                    }
                                                    return (
                                                        <DocumentViewer
                                                            url={sanitizeUrl(activeItem.file_url)}
                                                            type={activeItem.content_type}
                                                            title={activeItem.title}
                                                        />
                                                    );
                                                })()}
                                            </div>

                                            {/* Lesson Description */}
                                            <div className="mb-8 md:mb-12">
                                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-6 mb-4 md:mb-6">
                                                    <h2 className="text-xl sm:text-3xl md:text-5xl font-black text-slate-900 leading-tight tracking-tight">
                                                        {activeItem.title}
                                                    </h2>
                                                    {sanitizeUrl(activeItem.file_url) && (
                                                        <a
                                                            href={sanitizeUrl(activeItem.file_url)}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="self-start shrink-0 flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50"
                                                        >
                                                            <Icon name='open_in_new' className='text-[20px]' />
                                                            Open in new tab
                                                        </a>
                                                    )}
                                                </div>
                                                <p className="text-sm sm:text-base md:text-xl text-slate-500 leading-relaxed max-w-4xl">
                                                    {moduleData.description}
                                                </p>
                                            </div>

                                            {/* Instructor Info */}
                                            <div className="flex flex-wrap items-center gap-6 sm:gap-12 py-6 md:py-10 border-t border-slate-100">
                                                <div className="flex items-center gap-4">
                                                    {/* Phase 32-03 */}
                                                    <Avatar
                                                        user={moduleData.created_by}
                                                        size="md"
                                                        className="sm:!w-12 sm:!h-12 !rounded-2xl border border-emerald-100"
                                                    />
                                                    <div>
                                                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Instructor</p>
                                                        <p className="text-sm sm:text-base font-bold text-slate-900 leading-none">{moduleData.created_by?.full_name || '—'}</p>
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Difficulty</p>
                                                    <p className="text-sm sm:text-base font-bold text-emerald-600 leading-none capitalize">{moduleData.difficulty || '—'}</p>
                                                </div>
                                            </div>

                                        </motion.div>
                                    ) : (
                                        <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
                                            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                                                <Icon name='auto_stories' className='text-4xl text-slate-300' />
                                            </div>
                                            <h3 className="text-2xl font-black text-slate-900 mb-2">No content selected</h3>
                                            <p className="text-slate-500 font-medium">Pick a lesson from the sidebar to begin.</p>
                                        </div>
                                    )}

                                </AnimatePresence>
                            </div>
                        </div>

                        {/* 3. Sticky Footer Navigation */}
                        <footer className="shrink-0 h-20 md:h-24 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-30 px-3 sm:px-6 md:px-8">
                            <div className="h-full max-w-[2000px] mx-auto flex items-center justify-between gap-2">
                                <button
                                    onClick={() => goToItem('prev')}
                                    disabled={!hasPrev}
                                    className="flex items-center gap-1.5 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl border border-slate-200 text-slate-500 font-bold transition-all hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none text-sm sm:text-base"
                                >
                                    <Icon name='arrow_back' className='text-lg sm:text-2xl' />
                                    <span className="hidden sm:inline">Previous</span>
                                </button>

                                <button
                                    onClick={handleMarkComplete}
                                    disabled={isSaving || isCompleted(effectiveItemId)}
                                    className={`flex items-center gap-2 sm:gap-3 px-4 sm:px-8 md:px-10 py-2.5 sm:py-3.5 md:py-4 rounded-xl sm:rounded-2xl font-black transition-all shadow-xl text-xs sm:text-sm md:text-base ${isCompleted(effectiveItemId)
                                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-none'
                                        : isSaving
                                            ? 'bg-slate-100 text-slate-400 cursor-wait'
                                            : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98]'
                                        }`}
                                >
                                    {isCompleted(effectiveItemId) ? (
                                        <>
                                            <Icon name='check_circle' className='text-lg sm:text-xl' />
                                            <span className="hidden xs:inline">Mark as Complete</span>
                                            <span className="xs:hidden">Done</span>
                                        </>
                                    ) : isSaving ? (
                                        <>
                                            <Icon name='refresh' className='animate-spin text-lg sm:text-xl' />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Icon name='check_circle' className='text-lg sm:text-xl' />
                                            <span className="hidden sm:inline">Mark as Complete</span>
                                            <span className="sm:hidden">Complete</span>
                                        </>
                                    )}
                                </button>

                                <button
                                    onClick={() => goToItem('next')}
                                    disabled={!hasNext || !nextIsUnlocked}
                                    title={!nextIsUnlocked ? 'Complete the current lesson to unlock the next.' : undefined}
                                    className="flex items-center gap-1.5 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-slate-900 text-white font-black transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-30 shadow-xl shadow-slate-900/20 text-sm sm:text-base"
                                >
                                    <span className="hidden sm:inline">Next</span>
                                    <Icon
                                        name={hasNext && !nextIsUnlocked ? 'lock' : 'arrow_forward'}
                                        className='text-lg sm:text-2xl' />
                                </button>

                            </div>
                        </footer>
                    </main>

                    {/* Mobile backdrop — click anywhere outside the drawer to close it. */}
                    {sidebarOpen && (
                        <button
                            type="button"
                            aria-label="Close course content"
                            onClick={() => setSidebarOpen(false)}
                            className="lg:hidden fixed inset-0 z-20 bg-slate-900/40 backdrop-blur-sm cursor-pointer"
                        />
                    )}

                    {/* 4. Right Sidebar: Course Content — slides in/out on all screen sizes.
                        Solid white bg (was bg-slate-50/30 which rendered the underlying
                        viewer through the panel on mobile). */}
                    <aside id="course-content-sidebar" className={`shrink-0 border-l border-slate-200 bg-white flex flex-col overflow-hidden transition-all duration-300 absolute lg:static inset-y-0 right-0 z-30 shadow-2xl lg:shadow-none ${sidebarOpen ? 'w-[85vw] sm:w-[340px] lg:w-[400px]' : 'w-0'}`}>
                        <div className="shrink-0 p-6 flex items-center justify-between border-b border-slate-200 bg-white">
                            <div className="flex items-center gap-3">
                                <Icon name='list_alt' className='text-emerald-500' />
                                <h3 className="font-black text-slate-900 uppercase tracking-wider text-sm">Course Content</h3>
                            </div>
                        </div>


                        <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
                            {moduleLoading ? (
                                Array(5).fill(0).map((_, i) => (
                                    <div key={i} className="px-6 py-4 animate-pulse">
                                        <div className="h-4 bg-slate-100 rounded w-3/4 mb-2" />
                                        <div className="h-3 bg-slate-100 rounded w-1/2" />
                                    </div>
                                ))
                            ) : (
                                <div className="space-y-1">
                                    {items.map((group, gIdx) => {
                                        const unlocked = isItemUnlocked(gIdx);
                                        const completed = isCompleted(group.id);
                                        return (
                                            <div key={gIdx} className="border-b border-slate-100 last:border-0">
                                                <div className="px-6 py-4 bg-white flex items-center justify-between cursor-pointer group">
                                                    <h4 className="font-black text-[11px] text-emerald-600 uppercase tracking-widest">
                                                        Module {gIdx + 1}: {group.title?.split(' ')[0] || 'Content'}
                                                    </h4>
                                                    <Icon
                                                        name='keyboard_arrow_down'
                                                        className='text-lg text-slate-300 group-hover:text-emerald-500 transition-colors' />
                                                </div>

                                                {/* Sub-item matching your reference (2.1, 2.2, etc) */}
                                                <button
                                                    onClick={() => {
                                                        if (!unlocked) {
                                                            toast.error('Complete previous lessons first.');
                                                            return;
                                                        }
                                                        setActiveItemId(group.id);
                                                    }}
                                                    disabled={!unlocked}
                                                    title={!unlocked ? 'Locked — finish the previous lesson to unlock.' : undefined}
                                                    className={`w-full text-left px-6 py-6 flex items-center gap-5 transition-all relative ${
                                                        !unlocked
                                                            ? 'opacity-60 cursor-not-allowed bg-slate-50/50'
                                                            : effectiveItemId === group.id
                                                                ? 'bg-emerald-50/50'
                                                                : 'hover:bg-slate-50'
                                                        }`}
                                                >

                                                    {/* Active Indicator Bar */}
                                                    {effectiveItemId === group.id && (
                                                        <motion.div layoutId="sidebar-active" className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />
                                                    )}

                                                    <div className={`shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${completed
                                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                                                        : effectiveItemId === group.id
                                                            ? 'bg-slate-900 text-white shadow-lg'
                                                            : 'bg-slate-100 text-slate-400'
                                                        }`}>

                                                        {completed ? (
                                                            <Icon name='check' className='text-[20px]' />
                                                        ) : effectiveItemId === group.id ? (
                                                            <Icon name='play_arrow' className='text-[20px] animate-pulse' />
                                                        ) : (
                                                            <Icon
                                                                name={TYPE_CONFIG[group.content_type]?.icon || 'description'}
                                                                className='text-[20px]' />
                                                        )}
                                                    </div>

                                                    <div className="flex-1 min-w-0">
                                                        <p className={`text-sm font-bold truncate ${effectiveItemId === group.id ? 'text-slate-900' : 'text-slate-600'
                                                            }`}>

                                                            {gIdx + 1}.{1} {group.title}
                                                        </p>
                                                        <div className="flex items-center gap-3 mt-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                            <span className="flex items-center gap-1">
                                                                <Icon name={TYPE_CONFIG[group.content_type]?.icon} className='text-[12px]' />
                                                                {TYPE_CONFIG[group.content_type]?.label}
                                                            </span>
                                                            {group.duration_minutes > 0 && (
                                                                <>
                                                                    <span>·</span>
                                                                    <span>{group.duration_minutes}m</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Trailing indicator: lock if not yet unlocked,
                                                        check_circle if completed, blank otherwise. */}
                                                    {!unlocked ? (
                                                        <Icon name='lock' className='text-[18px] text-slate-300' />
                                                    ) : completed ? (
                                                        <Icon name='check_circle' className='text-[18px] text-emerald-500' />
                                                    ) : null}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </aside>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default ContentViewerPage;
