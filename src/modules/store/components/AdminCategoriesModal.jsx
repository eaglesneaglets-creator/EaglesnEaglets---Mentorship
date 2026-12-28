import { useState } from 'react';
import Modal from '@shared/components/ui/Modal';
import { toast } from '@shared/components/ui/toast-utils';
import { useAllCategories, useSaveCategory } from '../hooks/useStore';

const FIELD = 'min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

const CategoryRow = ({ category, onSave, isSaving }) => {
    const [name, setName] = useState(category.name);
    const changed = name.trim() && name.trim() !== category.name;
    return (
        <li className="flex items-center gap-2 py-2">
            <input
                aria-label={`Name of ${category.name}`}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`${FIELD} ${category.is_active ? '' : 'text-slate-400'}`}
            />
            {changed && (
                <button type="button" disabled={isSaving} onClick={() => onSave({ id: category.id, name: name.trim() })} className="px-2 text-sm font-semibold text-primary hover:underline disabled:opacity-50">
                    Save
                </button>
            )}
            <button type="button" disabled={isSaving} onClick={() => onSave({ id: category.id, is_active: !category.is_active })} className="w-14 text-sm font-semibold text-slate-600 hover:underline disabled:opacity-50">
                {category.is_active ? 'Hide' : 'Show'}
            </button>
        </li>
    );
};

/** Add, rename and hide store categories. */
const AdminCategoriesModal = ({ onClose }) => {
    const { data, isLoading } = useAllCategories();
    const save = useSaveCategory();
    const [newName, setNewName] = useState('');
    const categories = data?.data ?? [];

    const handleSave = (values, onDone) => save.mutate(values, {
        onSuccess: () => { toast.success('Category saved.'); onDone?.(); },
        onError: (err) => toast.error(err.message || 'Could not save the category.'),
    });

    return (
        <Modal isOpen onClose={onClose}>
            <Modal.Header onClose={onClose}>Store categories</Modal.Header>
            <Modal.Body>
                <form
                    className="mb-3 flex gap-2"
                    onSubmit={(e) => { e.preventDefault(); handleSave({ name: newName.trim() }, () => setNewName('')); }}
                >
                    <input aria-label="New category name" placeholder="New category name" maxLength={100} value={newName} onChange={(e) => setNewName(e.target.value)} className={FIELD} />
                    <button type="submit" disabled={!newName.trim() || save.isPending} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50">
                        Add
                    </button>
                </form>
                {isLoading ? <p className="text-sm text-slate-500">Loading…</p> : (
                    <ul className="divide-y divide-slate-100">
                        {categories.map((c) => (
                            <CategoryRow key={`${c.id}-${c.name}`} category={c} onSave={handleSave} isSaving={save.isPending} />
                        ))}
                    </ul>
                )}
                <p className="mt-3 text-xs text-slate-500">A hidden category disappears from the store filter. Its products stay on sale.</p>
            </Modal.Body>
        </Modal>
    );
};

export default AdminCategoriesModal;
