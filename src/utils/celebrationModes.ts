import type {
  CelebrationModeId,
  CelebrationModeSettings,
  CelebrationPreviewMode,
  SiteContentData
} from '../types';

/**
 * Date-Driven Wedding Celebration Modes Engine — Africa/Lagos (WAT, UTC+1)
 *
 * Strictly computes all wedding phases and countdowns in Africa/Lagos (UTC+1, no DST)
 * regardless of each visitor's local device timezone.
 */

export const WEDDING_TIMEZONE = 'Africa/Lagos';
export const WAT_OFFSET_MS = 60 * 60 * 1000; // UTC+1 (Nigeria does not observe DST)

export const WEDDING_DATE_SHORT = '12.12.2026';

export const DEFAULT_CEREMONY_TARGET_ISO = '2026-12-12T10:00:00+01:00';
export const DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO = '2026-12-11T12:00:00+01:00';
export const DEFAULT_WEDDING_DAY_START_ISO = '2026-12-12T00:00:00+01:00';
export const DEFAULT_EVENING_TRANSITION_ISO = '2026-12-12T18:00:00+01:00';
export const LEGACY_MIDNIGHT_UNLOCK_ISO = '2026-12-12T00:00:00+01:00';

export const DEFAULT_CEREMONY_TARGET_EPOCH_MS = Date.parse(DEFAULT_CEREMONY_TARGET_ISO); // 1797066000000
export const DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS = Date.parse(
  DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO
); // 1796986800000
export const DEFAULT_WEDDING_DAY_START_EPOCH_MS = Date.parse(DEFAULT_WEDDING_DAY_START_ISO); // 1797030000000
export const DEFAULT_EVENING_TRANSITION_EPOCH_MS = Date.parse(DEFAULT_EVENING_TRANSITION_ISO); // 1797094800000

export const DEFAULT_EARLY_CELEBRATION_HEADING = 'The Wedding Celebration Begins!';
export const DEFAULT_EARLY_CELEBRATION_MESSAGE =
  'The big day is almost here. As we prepare to celebrate love, you can start sharing your favourite moments and memories with us.';

export const DEFAULT_WEDDING_DAY_HEADING = "IT'S OUR WEDDING DAY!";
export const DEFAULT_WEDDING_DAY_MESSAGE =
  'Today, two hearts become one, and a beautiful new chapter begins. Thank you for being part of our story.';
export const DEFAULT_WEDDING_DAY_CELEBRATING_LINE = "Today, we're celebrating forever.";

export const DEFAULT_THANK_YOU_HEADING = 'THANK YOU FOR CELEBRATING WITH US!';
export const DEFAULT_THANK_YOU_PARAGRAPHS: string[] = [
  'Our hearts are full of gratitude for everyone who celebrated with us in person, joined in prayer, sent warm wishes, or supported us along the way.',
  'Your love, presence, laughter, and kindness made our wedding day truly unforgettable. As we begin this beautiful chapter together, we are so thankful to have you in our lives.',
  'Please explore our wedding gallery below and share the photos and videos you captured so we can relive these precious memories forever.'
];
export const DEFAULT_THANK_YOU_MESSAGE = DEFAULT_THANK_YOU_PARAGRAPHS.join('\n\n');

export const DEFAULT_POST_EVENT_GALLERY_HEADING = "THE DAY WE'LL ALWAYS REMEMBER";
export const DEFAULT_POST_EVENT_GALLERY_SUPPORTING =
  'Every photograph tells a story. Browse the beautiful moments captured throughout our celebration, and help us complete this collection by sharing the memories on your camera.';
export const DEFAULT_POST_EVENT_GALLERY_REMINDER =
  "Still have beautiful moments on your phone? We'd love to see them! Help us preserve every smile, dance, laugh and unforgettable moment from our special day.";

export const DEFAULT_CELEBRATION_MODE_SETTINGS: CelebrationModeSettings = {
  autoTransitionsEnabled: true,
  earlyCelebrationUnlockISO: DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO,
  eveningTransitionISO: DEFAULT_EVENING_TRANSITION_ISO,
  thankYouHeading: DEFAULT_THANK_YOU_HEADING,
  thankYouMessage: DEFAULT_THANK_YOU_MESSAGE
};

export interface CelebrationModeMeta {
  id: CelebrationModeId;
  label: string;
  shortLabel: string;
  scheduleSummary: string;
  description: string;
}

export const CELEBRATION_MODE_CATALOG: CelebrationModeMeta[] = [
  {
    id: 'countdown',
    label: 'Countdown Mode',
    shortLabel: 'Countdown',
    scheduleSummary: 'Before Fri, 11 Dec 2026 · 12:00 PM WAT',
    description:
      'Preserves the standard pre-wedding homepage and live countdown to 12 December 2026 at 10:00 AM WAT.'
  },
  {
    id: 'early_celebration',
    label: 'Early Celebration Mode',
    shortLabel: 'Early Celebration',
    scheduleSummary: 'Fri, 11 Dec 2026 · 12:00 PM – 11:59 PM WAT',
    description:
      'Unlocks guest gallery uploads early, displays the celebration announcement banner, and keeps the countdown to the ceremony.'
  },
  {
    id: 'wedding_day_pre_ceremony',
    label: 'Wedding Day Mode (Pre-Ceremony)',
    shortLabel: 'Wedding Day (Before 10 AM)',
    scheduleSummary: 'Sat, 12 Dec 2026 · 12:00 AM – 9:59 AM WAT',
    description:
      "Displays \"IT'S OUR WEDDING DAY!\" hero with 12.12.2026, prominent gallery upload CTAs, ceremony schedule, and a subtle countdown to 10:00 AM."
  },
  {
    id: 'wedding_day_ceremony',
    label: 'Wedding Day Mode (Ceremony & Celebration)',
    shortLabel: 'Wedding Day (10 AM – 6 PM)',
    scheduleSummary: 'Sat, 12 Dec 2026 · 10:00 AM – 5:59 PM WAT',
    description:
      'Replaces the ceremony countdown with "Today, we\'re celebrating forever." while spotlighting the schedule, venue, and guest photo/video uploads.'
  },
  {
    id: 'thank_you',
    label: 'Thank-You & Gallery Mode',
    shortLabel: 'Thank-You & Memories',
    scheduleSummary: 'Sat, 12 Dec 2026 · 6:00 PM WAT onward',
    description:
      'Makes the Thank-You hero the main landing section and elevates the Wedding Gallery directly underneath while keeping uploads open.'
  }
];

export const CELEBRATION_MODE_MAP: Record<CelebrationModeId, CelebrationModeMeta> =
  CELEBRATION_MODE_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<CelebrationModeId, CelebrationModeMeta>
  );

/**
 * Parse an ISO string or bare YYYY-MM-DDTHH:mm(:ss) datetime strictly in Africa/Lagos (WAT, +01:00).
 * Never falls back to interpreting a timezone-less string in the visitor's local timezone.
 */
export function parseWatDateTimeToEpochMs(
  input: string | undefined | null,
  fallbackEpochMs: number
): number {
  if (typeof input !== 'string') return fallbackEpochMs;
  const trimmed = input.trim();
  if (!trimmed) return fallbackEpochMs;

  // Bare datetime-local format: YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss
  const bareMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/);
  if (bareMatch) {
    const seconds = bareMatch[3] ?? '00';
    const normalized = `${bareMatch[1]}T${bareMatch[2]}:${seconds}+01:00`;
    const parsed = Date.parse(normalized);
    return Number.isFinite(parsed) ? parsed : fallbackEpochMs;
  }

  // Date-only format: YYYY-MM-DD -> midnight WAT
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = Date.parse(`${trimmed}T00:00:00+01:00`);
    return Number.isFinite(parsed) ? parsed : fallbackEpochMs;
  }

  // Explicit timezone offset or Z suffix
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    return Number.isFinite(parsed) ? parsed : fallbackEpochMs;
  }

  // Fallback: attempt parsing with explicit +01:00
  const withOffset = Date.parse(`${trimmed}+01:00`);
  if (Number.isFinite(withOffset)) return withOffset;
  return fallbackEpochMs;
}

/**
 * Convert an ISO timestamp (or epoch ms) into a YYYY-MM-DDTHH:mm string in Africa/Lagos (WAT)
 * suitable for `<input type="datetime-local">` so admins always edit in WAT regardless of device TZ.
 */
export function isoToWatDateTimeLocal(
  isoOrEpoch: string | number | undefined,
  fallbackEpochMs: number
): string {
  const epochMs =
    typeof isoOrEpoch === 'number' && Number.isFinite(isoOrEpoch)
      ? isoOrEpoch
      : parseWatDateTimeToEpochMs(
          typeof isoOrEpoch === 'string' ? isoOrEpoch : undefined,
          fallbackEpochMs
        );
  const watDate = new Date(epochMs + WAT_OFFSET_MS);
  const yyyy = watDate.getUTCFullYear();
  const mm = String(watDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(watDate.getUTCDate()).padStart(2, '0');
  const hh = String(watDate.getUTCHours()).padStart(2, '0');
  const min = String(watDate.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

/**
 * Convert a `<input type="datetime-local">` value edited in WAT back into canonical ISO +01:00.
 */
export function watDateTimeLocalToIso(localValue: string, fallbackIso: string): string {
  const trimmed = (localValue || '').trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/);
  if (!match) return fallbackIso;
  const seconds = match[3] ?? '00';
  const candidate = `${match[1]}T${match[2]}:${seconds}+01:00`;
  return Number.isFinite(Date.parse(candidate)) ? candidate : fallbackIso;
}

/**
 * Compute the start of the calendar day (00:00:00 WAT) for any epoch timestamp in Africa/Lagos.
 */
export function getWatStartOfDayEpochMs(epochMs: number): number {
  const watDate = new Date(epochMs + WAT_OFFSET_MS);
  const startUtcMs = Date.UTC(
    watDate.getUTCFullYear(),
    watDate.getUTCMonth(),
    watDate.getUTCDate(),
    0,
    0,
    0,
    0
  );
  return startUtcMs - WAT_OFFSET_MS;
}

/**
 * Format an epoch timestamp in Africa/Lagos (WAT) for guest & admin UI displays.
 */
export function formatWatDateTimeDisplay(
  epochMs: number,
  options?: { includeSeconds?: boolean; includeWeekday?: boolean }
): string {
  if (!Number.isFinite(epochMs)) return '12 December 2026 · 10:00 AM WAT';
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: WEDDING_TIMEZONE,
      weekday: options?.includeWeekday !== false ? 'long' : undefined,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: options?.includeSeconds ? '2-digit' : undefined,
      hour12: true
    }).format(new Date(epochMs));
    return `${formatted} WAT`;
  } catch {
    const local = isoToWatDateTimeLocal(epochMs, DEFAULT_CEREMONY_TARGET_EPOCH_MS);
    return `${local.replace('T', ' ')} WAT`;
  }
}

/**
 * Format compact WAT date/time badge (e.g., "Fri, 11 Dec 2026 · 12:00 PM WAT").
 */
export function formatWatShortDisplay(epochMs: number): string {
  if (!Number.isFinite(epochMs)) return '11 Dec 2026 · 12:00 PM WAT';
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: WEDDING_TIMEZONE,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(new Date(epochMs));
    return `${formatted} WAT`;
  } catch {
    return formatWatDateTimeDisplay(epochMs);
  }
}

export interface TimezoneSafeCountdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMsRemaining: number;
  isReached: boolean;
}

/**
 * Pure UTC-epoch countdown calculation targeting an exact WAT timestamp.
 * Produces identical output across every visitor timezone worldwide.
 */
export function computeTimezoneSafeCountdown(
  targetEpochMs: number,
  nowMs: number
): TimezoneSafeCountdown {
  const diff = Math.max(0, targetEpochMs - nowMs);
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMsRemaining: 0,
      isReached: true
    };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return {
    days,
    hours,
    minutes,
    seconds,
    totalMsRemaining: diff,
    isReached: false
  };
}

/**
 * Split multi-paragraph thank-you text cleanly into display paragraphs.
 */
export function splitMessageParagraphs(text: string | undefined): string[] {
  if (typeof text !== 'string') return [...DEFAULT_THANK_YOU_PARAGRAPHS];
  const parts = text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  return parts.length > 0 ? parts : [...DEFAULT_THANK_YOU_PARAGRAPHS];
}

/**
 * Sanitize celebration mode configuration persisted in Firestore or edited in Admin.
 */
export function sanitizeCelebrationModeSettings(
  raw: unknown,
  fallbackGalleryUnlockISO?: string
): CelebrationModeSettings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  // If no explicit earlyCelebrationUnlockISO has been saved yet and siteContent still has
  // a custom (non-legacy midnight) galleryUnlockISO, respect it; otherwise default to Friday 12:00 PM WAT.
  const fallbackEarlyIso =
    typeof fallbackGalleryUnlockISO === 'string' &&
    fallbackGalleryUnlockISO.trim() &&
    fallbackGalleryUnlockISO.trim() !== LEGACY_MIDNIGHT_UNLOCK_ISO
      ? fallbackGalleryUnlockISO.trim()
      : DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO;

  const rawEarlyIso =
    typeof obj.earlyCelebrationUnlockISO === 'string' && obj.earlyCelebrationUnlockISO.trim()
      ? obj.earlyCelebrationUnlockISO.trim()
      : fallbackEarlyIso;
  const earlyEpoch = parseWatDateTimeToEpochMs(
    rawEarlyIso,
    DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS
  );
  const earlyCelebrationUnlockISO = watDateTimeLocalToIso(
    isoToWatDateTimeLocal(earlyEpoch, DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS),
    DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO
  );

  const rawEveningIso =
    typeof obj.eveningTransitionISO === 'string' && obj.eveningTransitionISO.trim()
      ? obj.eveningTransitionISO.trim()
      : DEFAULT_EVENING_TRANSITION_ISO;
  const eveningEpoch = parseWatDateTimeToEpochMs(
    rawEveningIso,
    DEFAULT_EVENING_TRANSITION_EPOCH_MS
  );
  const eveningTransitionISO = watDateTimeLocalToIso(
    isoToWatDateTimeLocal(eveningEpoch, DEFAULT_EVENING_TRANSITION_EPOCH_MS),
    DEFAULT_EVENING_TRANSITION_ISO
  );

  const thankYouHeading =
    typeof obj.thankYouHeading === 'string' && obj.thankYouHeading.trim().length > 0
      ? obj.thankYouHeading.trim().slice(0, 140)
      : DEFAULT_THANK_YOU_HEADING;

  const thankYouMessage =
    typeof obj.thankYouMessage === 'string' && obj.thankYouMessage.trim().length > 0
      ? obj.thankYouMessage.trim().slice(0, 2000)
      : DEFAULT_THANK_YOU_MESSAGE;

  return {
    autoTransitionsEnabled: obj.autoTransitionsEnabled !== false,
    earlyCelebrationUnlockISO,
    eveningTransitionISO,
    thankYouHeading,
    thankYouMessage
  };
}

export interface CelebrationScheduleBoundaries {
  earlyUnlockMs: number;
  weddingDayStartMs: number;
  ceremonyStartMs: number;
  eveningTransitionMs: number;
}

export function resolveCelebrationBoundaries(
  siteContent: Pick<SiteContentData, 'ceremonyTargetISO' | 'galleryUnlockISO' | 'celebrationModes'>
): CelebrationScheduleBoundaries {
  const settings = sanitizeCelebrationModeSettings(
    siteContent.celebrationModes,
    siteContent.galleryUnlockISO
  );

  const ceremonyStartMs = parseWatDateTimeToEpochMs(
    siteContent.ceremonyTargetISO,
    DEFAULT_CEREMONY_TARGET_EPOCH_MS
  );
  // Wedding Day begins at 00:00:00 WAT on the wedding date (Saturday, 12 December 2026)
  const weddingDayStartMs = getWatStartOfDayEpochMs(ceremonyStartMs);

  const earlyUnlockMs = parseWatDateTimeToEpochMs(
    settings.earlyCelebrationUnlockISO,
    DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS
  );

  const eveningTransitionMs = parseWatDateTimeToEpochMs(
    settings.eveningTransitionISO,
    DEFAULT_EVENING_TRANSITION_EPOCH_MS
  );

  return {
    earlyUnlockMs,
    weddingDayStartMs,
    ceremonyStartMs,
    eveningTransitionMs
  };
}

/**
 * Determine the live celebration mode at a given UTC epoch timestamp (in Africa/Lagos time).
 */
export function evaluateLiveCelebrationMode(
  nowMs: number,
  boundaries: CelebrationScheduleBoundaries,
  autoTransitionsEnabled: boolean
): CelebrationModeId {
  if (!autoTransitionsEnabled) {
    return 'countdown';
  }

  if (nowMs >= boundaries.eveningTransitionMs) {
    return 'thank_you';
  }

  if (nowMs >= boundaries.ceremonyStartMs) {
    return 'wedding_day_ceremony';
  }

  if (nowMs >= boundaries.weddingDayStartMs) {
    return 'wedding_day_pre_ceremony';
  }

  if (nowMs >= boundaries.earlyUnlockMs) {
    return 'early_celebration';
  }

  return 'countdown';
}

/**
 * Pick a representative WAT reference timestamp when an admin previews a future/past mode,
 * so countdowns, schedule badges, and gallery unlock states behave authentically in preview.
 */
export function getPreviewReferenceNowMs(
  previewMode: CelebrationModeId,
  actualNowMs: number,
  boundaries: CelebrationScheduleBoundaries
): number {
  switch (previewMode) {
    case 'countdown':
      // If we are already before Friday unlock, keep the real live countdown ticking
      if (actualNowMs < boundaries.earlyUnlockMs) {
        return actualNowMs;
      }
      // Otherwise simulate 48 hours before ceremony
      return boundaries.ceremonyStartMs - 48 * 60 * 60 * 1000;
    case 'early_celebration': {
      // Simulate 2 hours after Friday gallery unlock (clamped before wedding day start)
      const candidate = boundaries.earlyUnlockMs + 2 * 60 * 60 * 1000;
      return Math.min(candidate, boundaries.weddingDayStartMs - 60 * 60 * 1000);
    }
    case 'wedding_day_pre_ceremony': {
      // Simulate 1 hour 30 minutes before ceremony (8:30 AM WAT on wedding day)
      const candidate = boundaries.ceremonyStartMs - 90 * 60 * 1000;
      return Math.max(boundaries.weddingDayStartMs + 60 * 1000, candidate);
    }
    case 'wedding_day_ceremony': {
      // Simulate 3 hours after ceremony start (1:00 PM WAT), clamped before evening transition
      const candidate = boundaries.ceremonyStartMs + 3 * 60 * 60 * 1000;
      return Math.min(candidate, boundaries.eveningTransitionMs - 60 * 60 * 1000);
    }
    case 'thank_you':
      // Simulate 1 hour after evening transition (7:00 PM WAT)
      return boundaries.eveningTransitionMs + 60 * 60 * 1000;
  }
}

export interface ResolvedCelebrationState {
  mode: CelebrationModeId;
  liveMode: CelebrationModeId;
  isPreview: boolean;
  previewSelection: CelebrationPreviewMode;
  autoTransitionsEnabled: boolean;
  effectiveNowMs: number;
  actualNowMs: number;
  boundaries: CelebrationScheduleBoundaries;
  ceremonyCountdown: TimezoneSafeCountdown;
  isGalleryUnlockedBySchedule: boolean;
  isWeddingDay: boolean;
  isCeremonyTimeOrLater: boolean;
  isPostEvent: boolean;
  weddingDateShort: string;
  thankYouHeading: string;
  thankYouMessage: string;
  thankYouParagraphs: string[];
  earlyUnlockFormattedWat: string;
  eveningTransitionFormattedWat: string;
  nextTransitionMs: number | null;
  meta: CelebrationModeMeta;
  liveMeta: CelebrationModeMeta;
}

/**
 * Resolve complete, reactive celebration state for rendering across the wedding website & gallery.
 *
 * Security invariant: `adminPreviewMode` MUST only be passed when `isAuthorizedAdmin === true`.
 * As an extra safeguard, this function accepts `isAuthorizedAdmin` explicitly and ignores
 * `adminPreviewMode` unless `isAuthorizedAdmin === true`.
 */
export function resolveCelebrationState(params: {
  nowMs: number;
  siteContent: Pick<
    SiteContentData,
    'ceremonyTargetISO' | 'galleryUnlockISO' | 'celebrationModes'
  >;
  isAuthorizedAdmin?: boolean;
  adminPreviewMode?: CelebrationPreviewMode | null;
}): ResolvedCelebrationState {
  const { nowMs, siteContent, isAuthorizedAdmin = false, adminPreviewMode } = params;
  const settings = sanitizeCelebrationModeSettings(
    siteContent.celebrationModes,
    siteContent.galleryUnlockISO
  );
  const boundaries = resolveCelebrationBoundaries(siteContent);

  const liveMode = evaluateLiveCelebrationMode(
    nowMs,
    boundaries,
    settings.autoTransitionsEnabled
  );

  const validPreview: CelebrationModeId | null =
    isAuthorizedAdmin &&
    adminPreviewMode &&
    adminPreviewMode !== 'live' &&
    adminPreviewMode in CELEBRATION_MODE_MAP
      ? (adminPreviewMode as CelebrationModeId)
      : null;

  const isPreview = validPreview !== null;
  const mode: CelebrationModeId = validPreview ?? liveMode;
  const effectiveNowMs = isPreview
    ? getPreviewReferenceNowMs(mode, nowMs, boundaries)
    : nowMs;

  const ceremonyCountdown = computeTimezoneSafeCountdown(
    boundaries.ceremonyStartMs,
    effectiveNowMs
  );

  const isGalleryUnlockedBySchedule =
    mode === 'early_celebration' ||
    mode === 'wedding_day_pre_ceremony' ||
    mode === 'wedding_day_ceremony' ||
    mode === 'thank_you' ||
    effectiveNowMs >= boundaries.earlyUnlockMs;

  const isWeddingDay =
    mode === 'wedding_day_pre_ceremony' || mode === 'wedding_day_ceremony';
  const isCeremonyTimeOrLater =
    mode === 'wedding_day_ceremony' || mode === 'thank_you';
  const isPostEvent = mode === 'thank_you';

  // Identify next upcoming boundary for live transition scheduling
  const upcomingTransitions = [
    boundaries.earlyUnlockMs,
    boundaries.weddingDayStartMs,
    boundaries.ceremonyStartMs,
    boundaries.eveningTransitionMs
  ]
    .filter((ts) => ts > nowMs)
    .sort((a, b) => a - b);

  const nextTransitionMs =
    settings.autoTransitionsEnabled && upcomingTransitions.length > 0
      ? upcomingTransitions[0]
      : null;

  return {
    mode,
    liveMode,
    isPreview,
    previewSelection: validPreview ?? 'live',
    autoTransitionsEnabled: settings.autoTransitionsEnabled,
    effectiveNowMs,
    actualNowMs: nowMs,
    boundaries,
    ceremonyCountdown,
    isGalleryUnlockedBySchedule,
    isWeddingDay,
    isCeremonyTimeOrLater,
    isPostEvent,
    weddingDateShort: WEDDING_DATE_SHORT,
    thankYouHeading: settings.thankYouHeading,
    thankYouMessage: settings.thankYouMessage,
    thankYouParagraphs: splitMessageParagraphs(settings.thankYouMessage),
    earlyUnlockFormattedWat: formatWatDateTimeDisplay(boundaries.earlyUnlockMs),
    eveningTransitionFormattedWat: formatWatDateTimeDisplay(boundaries.eveningTransitionMs),
    nextTransitionMs,
    meta: CELEBRATION_MODE_MAP[mode],
    liveMeta: CELEBRATION_MODE_MAP[liveMode]
  };
}

/**
 * Determine whether Firestore siteContent still holds the legacy midnight Dec 12 unlock
 * timestamp instead of the Friday 12:00 PM WAT early-celebration unlock time.
 */
export function isUsingLegacyGalleryUnlockTimestamp(
  siteContent: Pick<SiteContentData, 'galleryUnlockISO' | 'celebrationModes'>
): boolean {
  const configuredEarly = siteContent.celebrationModes?.earlyCelebrationUnlockISO;
  if (configuredEarly && siteContent.galleryUnlockISO === configuredEarly) {
    return false;
  }
  return (
    (siteContent.galleryUnlockISO || '').trim() === LEGACY_MIDNIGHT_UNLOCK_ISO &&
    configuredEarly !== LEGACY_MIDNIGHT_UNLOCK_ISO
  );
}
