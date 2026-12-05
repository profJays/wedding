export interface RewardScrollMetricsInput {
  elementTopViewport: number;
  elementHeight: number;
  currentScrollY: number;
  headerHeight: number;
  viewportHeight: number;
  documentScrollHeight: number;
  topPadding?: number;
}

export interface ShouldTriggerRewardScrollInput {
  completionToken: number;
  lastScrolledToken: number;
  rewardUnlocked: boolean;
  hasRewardContent: boolean;
}

/**
 * Pure guard ensuring auto-scroll fires strictly once per actual puzzle completion
 * (never on initial page load with session-persisted unlock, never during active moves,
 * and never repeatedly on unrelated React re-renders).
 */
export function shouldTriggerRewardScroll(
  input: ShouldTriggerRewardScrollInput
): boolean {
  return (
    input.completionToken > 0 &&
    input.completionToken !== input.lastScrolledToken &&
    input.rewardUnlocked &&
    input.hasRewardContent
  );
}

/**
 * Computes a comfortable scroll target Y that places the musical reward card
 * cleanly below the sticky top navigation on both desktop and mobile viewports.
 */
export function computeRewardScrollTargetY(
  input: RewardScrollMetricsInput
): number {
  const safeHeaderHeight = Math.max(0, Number.isFinite(input.headerHeight) ? input.headerHeight : 64);
  const padding = Math.max(12, input.topPadding ?? 20);
  const elementTopDoc = input.elementTopViewport + input.currentScrollY;
  const maxScrollY = Math.max(0, input.documentScrollHeight - input.viewportHeight);

  // Ideal position: top of the reward card sits comfortably below the sticky header
  const idealTopAlignedY = elementTopDoc - (safeHeaderHeight + padding);

  return Math.max(0, Math.min(maxScrollY, Math.round(idealTopAlignedY)));
}

/**
 * Measures the live sticky header height and scrolls the reward container
 * smoothly (or immediately when prefers-reduced-motion is enabled) into view.
 */
export function scrollRewardElementIntoView(
  element: HTMLElement,
  options?: { reducedMotion?: boolean }
): number | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const rect = element.getBoundingClientRect();
  if (rect.height <= 0 && rect.width <= 0) {
    return null;
  }

  const headerEl = document.querySelector('header');
  const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 64;
  const docHeight = Math.max(
    document.documentElement?.scrollHeight ?? 0,
    document.body?.scrollHeight ?? 0
  );

  const targetY = computeRewardScrollTargetY({
    elementTopViewport: rect.top,
    elementHeight: rect.height,
    currentScrollY: window.scrollY || window.pageYOffset || 0,
    headerHeight,
    viewportHeight: window.innerHeight || 768,
    documentScrollHeight: docHeight,
    topPadding: 20
  });

  window.scrollTo({
    top: targetY,
    behavior: options?.reducedMotion ? 'auto' : 'smooth'
  });

  return targetY;
}
