import isMobile from 'ismobilejs';

export function isMobileDevice(userAgent?: string): boolean {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  try {
    return isMobile(ua).any;
  } catch {
    return false;
  }
}

export function isDesktopDevice(userAgent?: string): boolean {
  return !isMobileDevice(userAgent);
}
