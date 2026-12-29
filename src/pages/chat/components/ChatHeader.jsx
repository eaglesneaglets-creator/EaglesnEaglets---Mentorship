import { Avatar } from './_shared';
import { chatRoleLabel } from '../../../modules/chat/utils/roleLabel';

import Icon from '@shared/components/ui/Icon';

export default function ChatHeader({ conversation, onBack, currentUserId }) {
    if (!conversation) return null;
    const isNest = conversation.conversation_type === 'nest_group';
    const other = isNest ? null : conversation.participants?.find((p) => p.id !== currentUserId);
    const displayName = isNest ? (conversation.nest_name || 'Nest Group') : other ? `${other.first_name} ${other.last_name}` : 'Unknown';
    const subtitle = isNest
        ? `${conversation.participants?.length || 0} members`
        : chatRoleLabel(other);

    return (
        <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100 bg-white">
            <button onClick={onBack} className="lg:hidden w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center transition-colors">
                <Icon name='arrow_back' className='text-xl text-slate-500' />
            </button>
            <Avatar user={other} name={displayName} isNest={isNest} />
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
                <p className="text-xs text-slate-400">{subtitle}</p>
            </div>
        </div>
    );
}
