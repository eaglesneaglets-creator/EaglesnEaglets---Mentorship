import DOMPurify from 'dompurify';

const DEFAULT_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'b', 'i', 'em', 'strong', 'u', 's', 'strike',
    'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'blockquote', 'pre', 'code',
    'a', 'span', 'div',
  ],
  ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'class'],
  ADD_ATTR: ['target', 'rel'],
  ALLOW_DATA_ATTR: false,
  // Force target="_blank" links to have rel="noopener noreferrer"
  FORCE_BODY: false,
};

const TEXT_ONLY_CONFIG = {
  ALLOWED_TAGS: [],
  ALLOWED_ATTR: [],
  KEEP_CONTENT: true,
};

function sanitizeHtml(dirty, config = DEFAULT_CONFIG) {
  if (!dirty || typeof dirty !== 'string') {
    return '';
  }
  return DOMPurify.sanitize(dirty, config);
}

/**
 * Strip all HTML and return plain text
 * Use for displaying in contexts where HTML shouldn't render
 * @param {string} dirty - The untrusted HTML string
 * @returns {string} Plain text string
 */
export function sanitizeToText(dirty) {
  return sanitizeHtml(dirty, TEXT_ONLY_CONFIG);
}

/**
 * Strip Cloudinary delivery signature token (s--TOKEN--) from a URL.
 * When the Cloudinary account has unsigned delivery enabled, stored URLs with
 * signatures may fail or show security warnings. Stripping the token lets
 * Cloudinary serve the asset without it.
 * @param {string} url - Cloudinary URL that may contain s--TOKEN--
 * @returns {string} URL with signature segment removed, or original URL unchanged
 */
export function stripCloudinarySignature(url) {
  if (!url || typeof url !== 'string') return url;
  return url.replace(/\/s--[A-Za-z0-9_-]+--(?=\/)/, '');
}

/**
 * Sanitize URL to prevent javascript: and data: protocols
 * @param {string} url - The URL to sanitize
 * @returns {string} Safe URL or empty string if dangerous
 */
export function sanitizeUrl(url) {
  if (!url || typeof url !== 'string') {
    return '';
  }

  const trimmedUrl = url.trim().toLowerCase();

  const dangerousProtocols = [
    'javascript:',
    'data:',
    'vbscript:',
    'file:',
  ];

  for (const protocol of dangerousProtocols) {
    if (trimmedUrl.startsWith(protocol)) {
      return '';
    }
  }

  const safeProtocols = ['http://', 'https://', 'mailto:', 'tel:', '/', '#'];
  const isRelative = !trimmedUrl.includes(':');
  const isSafe = safeProtocols.some(p => trimmedUrl.startsWith(p));

  if (isRelative || isSafe) {
    return url;
  }

  return '';
}

/**
 * Validate and sanitize an image URL for use in <img src>
 * Blocks data: URLs, javascript:, and other dangerous protocols
 * @param {string} url - The potentially untrusted image URL
 * @returns {string} Safe URL or empty string if unsafe
 */
export function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') {
    return '';
  }

  const trimmedUrl = url.trim().toLowerCase();

  const dangerousProtocols = [
    'javascript:',
    'data:',
    'vbscript:',
    'file:',
    'blob:',
  ];

  for (const protocol of dangerousProtocols) {
    if (trimmedUrl.startsWith(protocol)) {
      return '';
    }
  }

  const isRelative = !trimmedUrl.includes(':');
  const isHttpHttps = trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://');

  if (isRelative || isHttpHttps) {
    return url;
  }

  return '';
}

/**
 * Validate redirect URL to prevent open redirect attacks
 * Only allows relative paths or same-origin absolute paths
 * @param {string} redirectUrl - The potentially untrusted redirect URL
 * @param {string} fallback - Safe fallback URL if redirect is invalid
 * @returns {string} Valid redirect URL or fallback
 */
export function validateRedirectUrl(redirectUrl, fallback = '/') {
  if (!redirectUrl || typeof redirectUrl !== 'string') {
    return fallback;
  }

  const trimmed = redirectUrl.trim();

  const dangerousPatterns = [
    'javascript:',
    'data:',
    'vbscript:',
  ];

  for (const pattern of dangerousPatterns) {
    if (trimmed.toLowerCase().includes(pattern)) {
      return fallback;
    }
  }

  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    if (trimmed.includes('..')) {
      return fallback;
    }
    return trimmed;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      if (url.origin === window.location.origin) {
        return trimmed;
      }
    } catch {
      return fallback;
    }
  }

  return fallback;
}
