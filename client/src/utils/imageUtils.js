export const DEFAULT_PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&auto=format&fit=crop';

export function getImageUrl(url) {
  if (!url) return DEFAULT_PLACEHOLDER_IMAGE;

  // Full HTTP/HTTPS URLs
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  // Relative upload paths
  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return cleanPath;
  }

  return DEFAULT_PLACEHOLDER_IMAGE;
}

export function handleImageError(e) {
  e.target.onerror = null;
  e.target.src = DEFAULT_PLACEHOLDER_IMAGE;
}
