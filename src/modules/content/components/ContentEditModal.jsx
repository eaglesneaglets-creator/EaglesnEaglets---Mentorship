import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUpdateModule } from '../hooks/useContent';
import { sanitizeImageUrl } from '../../../shared/utils/sanitize';

import Icon from '@shared/components/ui/Icon';

const ContentEditModal = ({ isOpen, onClose, module }) => {
    const [formData, setFormData] = useState({
        title: module?.title || '',
        description: module?.description || '',
        difficulty: module?.difficulty || 'beginner',
        visibility: module?.visibility || 'nest_only',
        is_published: module?.is_published ?? false,
    });

    const updateModuleMutation = useUpdateModule();

    const [prevModule, setPrevModule] = useState(module);
    if (prevModule !== module) {
        setPrevModule(module);
        if (module) {
            setFormData({
                title: module.title || '',
                description: module.description || '',
                difficulty: module.difficulty || 'beginner',
                visibility: module.visibility || 'nest_only',
                is_published: module.is_published ?? false,
            });
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        const payload = new FormData();
        payload.append('title', formData.title);
        payload.append('description', formData.description);
        payload.append('difficulty', formData.difficulty);
        payload.append('visibility', formData.visibility);
        payload.append('is_published', formData.is_published);

        if (formData.thumbnail) {
            payload.append('thumbnail', formData.thumbnail);
        }

        updateModuleMutation.mutate(
            { id: module.id, data: payload },
            {
                onSuccess: () => {
                    onClose();
                },
            }
        );
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl"
                >
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                        <h2 className="text-xl font-black text-slate-900">Edit Module</h2>
                        <button onClick={onClose} className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
                            <Icon name='close' />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-5">
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Module Title</label>
                            <input
                                type="text"
                                required
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-900 font-medium"
                                placeholder="e.g., Introduction to Neural Networks"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Description</label>
                            <textarea
                                rows={4}
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-900 font-medium resize-none"
                                placeholder="What will mentees learn in this module?"
                            />
                        </div>

                        <div>
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Difficulty</label>
                                <select
                                    value={formData.difficulty}
                                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-900 font-medium cursor-pointer"
                                >
                                    <option value="beginner">Beginner</option>
                                    <option value="intermediate">Intermediate</option>
                                    <option value="advanced">Advanced</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="module-visibility" className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Visibility</label>
                                <select
                                    id="module-visibility"
                                    value={formData.visibility}
                                    onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                >
                                    <option value="nest_only">Nest only</option>
                                    <option value="all_mentees">All mentees (Resource Center)</option>
                                </select>
                            </div>
                            <label className="flex items-center gap-3 self-end px-1 py-3 text-sm font-semibold text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.is_published}
                                    onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                                    className="w-4 h-4 accent-primary"
                                />
                                Published
                            </label>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Cover Image (Optional)</label>
                            <div className="flex items-center gap-4">
                                <div className="w-24 h-24 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                    {(formData.thumbnailPreview || module.thumbnail_url) ? (
                                        <img src={sanitizeImageUrl(formData.thumbnailPreview || module.thumbnail_url)} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <Icon name='image' className='text-slate-300 text-3xl' />
                                    )}
                                </div>
                                <div className="flex-1">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files[0];
                                            if (file) {
                                                setFormData({
                                                    ...formData,
                                                    thumbnail: file,
                                                    thumbnailPreview: URL.createObjectURL(file)
                                                });
                                            }
                                        }}
                                        className="hidden"
                                        id="module-thumb-edit"
                                    />
                                    <label
                                        htmlFor="module-thumb-edit"
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                                    >
                                        <Icon name='cloud_upload' className='text-base' />
                                        Change Thumbnail
                                    </label>
                                    <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                                        Recommended: 600x400px. JPG, PNG supported.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 px-6 py-3.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={updateModuleMutation.isPending}
                                className="flex-[2] items-center justify-center px-6 py-3.5 bg-primary text-white font-bold text-sm rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {updateModuleMutation.isPending ? 'Saving Changes...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default ContentEditModal;
