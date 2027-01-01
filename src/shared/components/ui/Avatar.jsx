import { useState } from 'react';
import PropTypes from 'prop-types';
import { sanitizeImageUrl } from '../../utils/sanitize';
import { getInitials, colorForName } from '../../utils/initials';
import { sizedAvatarUrl } from '../../utils/avatarUrl';

/**
 * THE single component deciding picture-vs-initials: every avatar should render
 * through here.
 *
 * Accepts several URL keys because endpoints disagree: `avatar_url` is the
 * standard, but some payloads still send `avatar` / `profile_picture`, and
 * mentor KYC data uses `display_picture`.
 */

const SIZES = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-14 h-14 text-base',
  xl: 'w-24 h-24 text-2xl',
};

/**
 * Rendered box in CSS pixels, matching the Tailwind classes above (w-6 = 24px).
 * Used to request a correctly-sized image from the CDN: a full-size upload
 * squeezed into a 24px box renders soft. Call sites that override the size via
 * `className` still get a sensible request from their nearest `size`.
 */
const SIZE_PX = { xs: 24, sm: 32, md: 40, lg: 56, xl: 96 };

const resolveName = (user, name) => {
  if (name) return name;
  if (!user) return '';
  if (user.full_name) return user.full_name;
  const joined = `${user.first_name || ''} ${user.last_name || ''}`.trim();
  return joined || user.name || '';
};

/**
 * Initials only. With no name at all, falls back to the email's FIRST LETTER:
 * two letters would read as a surname the person doesn't have.
 *
 * Kept separate from `resolveName` so the displayed name and the alt/title text
 * never become an email address.
 */
const resolveInitials = (displayName, user) => {
  if (displayName) return getInitials(displayName);
  const email = user?.email;
  if (typeof email === 'string' && email.trim()) {
    return email.trim()[0].toUpperCase();
  }
  return '?';
};

const resolveSrc = (user, src) => {
  const raw = src
    || user?.avatar_url
    || user?.profile_picture_url
    || user?.avatar
    || user?.profile_picture
    || user?.display_picture
    || '';
  // sanitizeImageUrl returns '' for unsafe/empty input → fall through to initials.
  return typeof raw === 'string' ? sanitizeImageUrl(raw) : '';
};

const Avatar = ({
  user = null,
  src = '',
  name = '',
  size = 'md',
  className = '',
  title,
  eager = false,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  const displayName = resolveName(user, name);
  // Ask the CDN for the size we actually render — see SIZE_PX.
  const px = SIZE_PX[size] || SIZE_PX.md;
  const resolvedSrc = sizedAvatarUrl(resolveSrc(user, src), px);
  const sizeCls = SIZES[size] || SIZES.md;
  const showImage = Boolean(resolvedSrc) && !failed;
  // `resolveName` returns '' (never null) for an unknown user, so `||` is what
  // drops the attribute — `?? undefined` would leave a useless title="".
  const tooltip = title || displayName || undefined;

  if (showImage) {
    return (
      <img
        src={resolvedSrc}
        // Empty alt when the name is unknown so screen readers skip the image
        // rather than announcing a filename.
        alt={displayName || ''}
        title={tooltip}
        // Lists render 15-50 of these (admin users, leaderboard, members, chat),
        // so defer the off-screen ones and never block the main thread decoding.
        // `eager` opts out for above-the-fold chrome — the sidebar avatar is
        // visible at first paint, and lazy-loading a visible image delays it.
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'async'}
        // Intrinsic size reserves the box before the bytes arrive, so a slow
        // avatar cannot shift the row it sits in (CLS). Matches SIZE_PX/SIZES;
        // CSS w-/h- classes still win for rendered size.
        width={px}
        height={px}
        // A dead URL degrades to initials instead of a broken-image icon: the fallback
        // chain can serve older KYC URLs whose files may be gone.
        onError={() => setFailed(true)}
        className={`rounded-full object-cover flex-shrink-0 ${sizeCls} ${className}`.trim()}
        {...rest}
      />
    );
  }

  return (
    <div
      title={tooltip}
      aria-label={displayName ? `${displayName} avatar` : undefined}
      className={`rounded-full flex-shrink-0 flex items-center justify-center font-bold text-white bg-gradient-to-br ${colorForName(displayName || user?.email || '')} ${sizeCls} ${className}`.trim()}
      {...rest}
    >
      {resolveInitials(displayName, user)}
    </div>
  );
};

Avatar.propTypes = {
  /** User-ish object; reads avatar_url → avatar → profile_picture → display_picture. */
  user: PropTypes.object,
  /** Explicit URL, for call sites without a user object (e.g. .values() aggregates). */
  src: PropTypes.string,
  /** Explicit name, when not derivable from `user`. */
  name: PropTypes.string,
  size: PropTypes.oneOf(['xs', 'sm', 'md', 'lg', 'xl']),
  className: PropTypes.string,
  title: PropTypes.string,
  /**
   * Set on above-the-fold avatars (sidebar, navbar) so they load eagerly and
   * decode synchronously. Everything in a scrollable list should leave this
   * false — that is where the win is.
   */
  eager: PropTypes.bool,
};

export default Avatar;
