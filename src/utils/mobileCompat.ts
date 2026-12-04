/**
 * Browser compatibility utilities for constrained mobile browsers
 * (e.g., Opera Mobile on Huawei P Smart 2019 / Android 9-10 / Chromium 80-112).
 */

export const MOBILE_COMPACT_BREAKPOINT_PX = 768;

/**
 * Safely scrolls the window to the top without passing `behavior: 'instant'`,
 * which throws a TypeError in Chromium < 113 and older Opera Android builds.
 */
export function scrollPageToTop(
  win: Pick<Window, 'scrollTo'> | undefined = typeof window !== 'undefined' ? window : undefined
): void {
  if (!win || typeof win.scrollTo !== 'function') return;
  try {
    win.scrollTo(0, 0);
  } catch {
    // Non-fatal in restricted iframe environments
  }
}

/**
 * Creates a timeout-backed AbortSignal using AbortController + setTimeout
 * so older Opera / Android WebView builds without `AbortSignal.timeout()` never throw.
 */
export function createSafeTimeoutSignal(timeoutMs: number): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const safeMs = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 12_000;
  const timer = setTimeout(() => {
    try {
      controller.abort();
    } catch {
      // Ignore abort errors
    }
  }, safeMs);
  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer),
  };
}

/**
 * Keeps the top VM stream viewport collapsed by default on compact mobile viewports
 * (< 768px) so chat and controls appear immediately above the fold, while remaining
 * expanded by default on tablets and desktops.
 */
export function shouldDefaultExpandVmStream(viewportWidth: number): boolean {
  if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) return false;
  return viewportWidth >= MOBILE_COMPACT_BREAKPOINT_PX;
}
