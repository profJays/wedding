import type {
  FunnelDropOffSummary,
  FunnelPathId,
  FunnelPathSummary,
  FunnelPeriodComparison,
  FunnelStageKey,
  FunnelStageMetric,
  FunnelTrendPoint
} from '../src/types.ts';

export interface FunnelStageDefinition {
  stageKey: FunnelStageKey;
  stepNumber: number;
  label: string;
  eventName: string;
}

export const PRIMARY_FUNNEL_STAGE_DEFS: FunnelStageDefinition[] = [
  {
    stageKey: 'invitation_opened',
    stepNumber: 1,
    label: 'Digital Invitation Opened',
    eventName: 'invitation_opened'
  },
  {
    stageKey: 'invitation_entry_click',
    stepNumber: 2,
    label: 'Invitation Entry Clicked',
    eventName: 'invitation_entry_click'
  },
  {
    stageKey: 'wedding_challenge_completed',
    stepNumber: 3,
    label: 'Wedding Challenge Completed',
    eventName: 'wedding_challenge_completed'
  },
  {
    stageKey: 'main_website_entered',
    stepNumber: 4,
    label: 'Main Website Entered',
    eventName: 'page_view (/)'
  },
  {
    stageKey: 'rsvp_form_opened',
    stepNumber: 5,
    label: 'RSVP Form Opened',
    eventName: 'rsvp_form_opened'
  },
  {
    stageKey: 'rsvp_submitted',
    stepNumber: 6,
    label: 'RSVP Successfully Submitted',
    eventName: 'rsvp_submitted'
  }
];

export const SKIP_CHALLENGE_STAGE_DEFS: FunnelStageDefinition[] = [
  {
    stageKey: 'invitation_opened',
    stepNumber: 1,
    label: 'Digital Invitation Opened',
    eventName: 'invitation_opened'
  },
  {
    stageKey: 'invitation_entry_click',
    stepNumber: 2,
    label: 'Invitation Entry Clicked',
    eventName: 'invitation_entry_click'
  },
  {
    stageKey: 'main_website_entered',
    stepNumber: 3,
    label: 'Main Website Entered (Skipped Challenge)',
    eventName: 'page_view (/)'
  },
  {
    stageKey: 'rsvp_form_opened',
    stepNumber: 4,
    label: 'RSVP Form Opened',
    eventName: 'rsvp_form_opened'
  },
  {
    stageKey: 'rsvp_submitted',
    stepNumber: 5,
    label: 'RSVP Successfully Submitted',
    eventName: 'rsvp_submitted'
  }
];

export const DIRECT_WEBSITE_STAGE_DEFS: FunnelStageDefinition[] = [
  {
    stageKey: 'main_website_entered',
    stepNumber: 1,
    label: 'Direct Main Website Visit',
    eventName: 'page_view (/)'
  },
  {
    stageKey: 'rsvp_form_opened',
    stepNumber: 2,
    label: 'RSVP Form Opened',
    eventName: 'rsvp_form_opened'
  },
  {
    stageKey: 'rsvp_submitted',
    stepNumber: 3,
    label: 'RSVP Successfully Submitted',
    eventName: 'rsvp_submitted'
  }
];

export interface Ga4FunnelSubReport {
  dimensionHeaders?: Array<{ name?: string }>;
  metricHeaders?: Array<{ name?: string }>;
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
}

export interface Ga4FunnelReportResponse {
  funnelTable?: Ga4FunnelSubReport;
  funnelVisualization?: Ga4FunnelSubReport;
  error?: {
    code?: number;
    status?: string;
    message?: string;
  };
}

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computePercent(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return roundOneDecimal((numerator / denominator) * 100);
}

export function computeRelativeDeltaPct(current: number, previous: number | null): number | null {
  if (previous === null || !Number.isFinite(previous) || previous <= 0) {
    return null;
  }
  return roundOneDecimal(((current - previous) / previous) * 100);
}

export function buildEmptyFunnelStages(defs: FunnelStageDefinition[]): FunnelStageMetric[] {
  return defs.map((def) => ({
    stageKey: def.stageKey,
    stepNumber: def.stepNumber,
    label: def.label,
    eventName: def.eventName,
    uniqueUsers: null,
    stageSessions: null,
    conversionFromPrevPct: null,
    dropOffCount: null,
    dropOffPct: null,
    avgSecondsFromPrevStage: null,
    previousPeriodUsers: null,
    deltaUsersPct: null
  }));
}

export function buildEmptyDropOffSummary(): FunnelDropOffSummary {
  return {
    mostCommonExitStage: null,
    lowestConversionStage: null,
    successfulJourneys: null,
    incompleteJourneys: null,
    inProgressJourneys: null,
    overallInvitationToRsvpPct: null,
    overallWebsiteToRsvpPct: null,
    avgTotalJourneySeconds: null
  };
}

/**
 * Parses GA4 v1alpha `runFunnelReport` table rows into step-indexed user counts for
 * `current` and (when requested) `previous` date ranges.
 */
export function extractGa4FunnelStepCounts(
  subReport: Ga4FunnelSubReport | undefined,
  stepCount: number,
  hasComparisonRange: boolean
): { current: number[]; previous: number[] | null } {
  const current = new Array<number>(stepCount).fill(0);
  const previous = hasComparisonRange ? new Array<number>(stepCount).fill(0) : null;

  if (!subReport || !Array.isArray(subReport.rows)) {
    return { current, previous };
  }

  const dimHeaders = subReport.dimensionHeaders || [];
  const dateRangeDimIdx = dimHeaders.findIndex((h) => h.name === 'dateRange');

  for (const row of subReport.rows) {
    const rawStepName = (row.dimensionValues?.[0]?.value || '').trim();
    const stepMatch = rawStepName.match(/^(\d+)\./);
    if (!stepMatch) continue;
    const stepIdx = Number(stepMatch[1]) - 1;
    if (!Number.isInteger(stepIdx) || stepIdx < 0 || stepIdx >= stepCount) continue;

    const rawUsers = Number(row.metricValues?.[0]?.value ?? '0');
    const users = Number.isFinite(rawUsers) ? Math.max(0, Math.round(rawUsers)) : 0;

    if (dateRangeDimIdx >= 0) {
      const rangeName = (row.dimensionValues?.[dateRangeDimIdx]?.value || '').trim();
      if (rangeName === 'RESERVED_TOTAL') continue;
      if (rangeName === 'current' || rangeName === 'date_range_0') {
        current[stepIdx] = users;
      } else if ((rangeName === 'previous' || rangeName === 'date_range_1') && previous) {
        previous[stepIdx] = users;
      }
    } else {
      current[stepIdx] = users;
    }
  }

  return { current, previous };
}

/**
 * Builds ordered FunnelStageMetric rows from user counts (strictly monotonic per closed funnel),
 * optional stage-level session counts, optional inter-stage average elapsed seconds, and optional
 * previous-period counts for comparison deltas.
 */
export function buildFunnelStageMetrics(
  defs: FunnelStageDefinition[],
  currentUsers: number[],
  options?: {
    stageSessions?: Array<number | null>;
    avgSecondsFromPrevStage?: Array<number | null>;
    previousUsers?: number[] | null;
  }
): FunnelStageMetric[] {
  return defs.map((def, idx) => {
    const users = Math.max(0, Math.round(currentUsers[idx] ?? 0));
    const prevStageUsers = idx > 0 ? Math.max(0, Math.round(currentUsers[idx - 1] ?? 0)) : users;

    const conversionFromPrevPct =
      idx === 0 ? (users > 0 ? 100 : null) : computePercent(users, prevStageUsers);

    const dropOffCount = idx === 0 ? 0 : Math.max(0, prevStageUsers - users);
    const dropOffPct =
      idx === 0 ? (users > 0 ? 0 : null) : computePercent(dropOffCount, prevStageUsers);

    const prevPeriodUsers =
      options?.previousUsers && idx < options.previousUsers.length
        ? Math.max(0, Math.round(options.previousUsers[idx] ?? 0))
        : null;

    return {
      stageKey: def.stageKey,
      stepNumber: def.stepNumber,
      label: def.label,
      eventName: def.eventName,
      uniqueUsers: users,
      stageSessions:
        options?.stageSessions && idx < options.stageSessions.length
          ? options.stageSessions[idx]
          : null,
      conversionFromPrevPct,
      dropOffCount,
      dropOffPct,
      avgSecondsFromPrevStage:
        options?.avgSecondsFromPrevStage && idx < options.avgSecondsFromPrevStage.length
          ? options.avgSecondsFromPrevStage[idx]
          : null,
      previousPeriodUsers: prevPeriodUsers,
      deltaUsersPct: computeRelativeDeltaPct(users, prevPeriodUsers)
    };
  });
}

/**
 * Computes drop-off diagnostics from ordered funnel stages.
 * When `processingGuardActive` is true and there are zero confirmed completions yet,
 * reports incomplete journeys transparently alongside the processing guard notice.
 */
export function computeDropOffSummary(
  primaryStages: FunnelStageMetric[],
  options?: {
    directWebsiteUsers?: number | null;
    directWebsiteRsvpSubmittedUsers?: number | null;
    inProgressJourneys?: number | null;
    avgTotalJourneySeconds?: number | null;
    suppressAbandonmentClassification?: boolean;
  }
): FunnelDropOffSummary {
  if (primaryStages.length === 0 || primaryStages[0].uniqueUsers === null) {
    return buildEmptyDropOffSummary();
  }

  const entryUsers = primaryStages[0].uniqueUsers ?? 0;
  const finalUsers = primaryStages[primaryStages.length - 1].uniqueUsers ?? 0;
  const inProgress = options?.inProgressJourneys ?? null;
  const incompleteRaw = Math.max(0, entryUsers - finalUsers - (inProgress ?? 0));

  let mostCommonExitStage: FunnelDropOffSummary['mostCommonExitStage'] = null;
  let lowestConversionStage: FunnelDropOffSummary['lowestConversionStage'] = null;

  if (!options?.suppressAbandonmentClassification) {
    for (let i = 1; i < primaryStages.length; i++) {
      const prevStage = primaryStages[i - 1];
      const curStage = primaryStages[i];
      const prevUsers = prevStage.uniqueUsers ?? 0;
      const dropped = curStage.dropOffCount ?? 0;
      const dropPct = curStage.dropOffPct;
      const convPct = curStage.conversionFromPrevPct;

      if (prevUsers > 0 && dropped > 0 && dropPct !== null) {
        if (
          !mostCommonExitStage ||
          dropped > mostCommonExitStage.dropOffCount ||
          (dropped === mostCommonExitStage.dropOffCount && dropPct > mostCommonExitStage.dropOffPct)
        ) {
          mostCommonExitStage = {
            stageKey: prevStage.stageKey,
            label: prevStage.label,
            dropOffCount: dropped,
            dropOffPct: dropPct
          };
        }
      }

      if (prevUsers > 0 && convPct !== null) {
        if (
          !lowestConversionStage ||
          convPct < lowestConversionStage.conversionFromPrevPct
        ) {
          lowestConversionStage = {
            stageKey: curStage.stageKey,
            label: curStage.label,
            conversionFromPrevPct: convPct
          };
        }
      }
    }
  }

  const websiteUsersTotal = options?.directWebsiteUsers ?? null;
  const websiteRsvpTotal = options?.directWebsiteRsvpSubmittedUsers ?? null;

  return {
    mostCommonExitStage,
    lowestConversionStage,
    successfulJourneys: finalUsers,
    incompleteJourneys: options?.suppressAbandonmentClassification ? null : incompleteRaw,
    inProgressJourneys: inProgress,
    overallInvitationToRsvpPct: computePercent(finalUsers, entryUsers),
    overallWebsiteToRsvpPct:
      websiteUsersTotal !== null && websiteRsvpTotal !== null
        ? computePercent(websiteRsvpTotal, websiteUsersTotal)
        : null,
    avgTotalJourneySeconds: options?.avgTotalJourneySeconds ?? null
  };
}

function formatIsoDateLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function parseGa4TrendedFunnelRows(
  visReport: Ga4FunnelSubReport | undefined
): FunnelTrendPoint[] {
  if (!visReport || !Array.isArray(visReport.rows)) return [];
  const dimHeaders = visReport.dimensionHeaders || [];
  const dateDimIdx = dimHeaders.findIndex((h) => h.name === 'date');
  if (dateDimIdx < 0) return [];

  const byDate = new Map<string, FunnelTrendPoint>();

  for (const row of visReport.rows) {
    const rawStep = (row.dimensionValues?.[0]?.value || '').trim();
    const stepMatch = rawStep.match(/^(\d+)\./);
    if (!stepMatch) continue;
    const stepIdx = Number(stepMatch[1]) - 1;

    const rawDate = (row.dimensionValues?.[dateDimIdx]?.value || '').trim();
    if (!/^\d{8}$/.test(rawDate)) continue;
    const iso = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;

    const users = Math.max(0, Math.round(Number(row.metricValues?.[0]?.value ?? '0') || 0));

    const pt = byDate.get(iso) || {
      date: iso,
      label: formatIsoDateLabel(iso),
      invitationOpened: 0,
      entryClicked: 0,
      challengeCompleted: 0,
      websiteEntered: 0,
      rsvpOpened: 0,
      rsvpSubmitted: 0
    };

    if (stepIdx === 0) pt.invitationOpened = users;
    else if (stepIdx === 1) pt.entryClicked = users;
    else if (stepIdx === 2) pt.challengeCompleted = users;
    else if (stepIdx === 3) pt.websiteEntered = users;
    else if (stepIdx === 4) pt.rsvpOpened = users;
    else if (stepIdx === 5) pt.rsvpSubmitted = users;

    byDate.set(iso, pt);
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function aggregateWeeklyFunnelTrends(daily: FunnelTrendPoint[]): FunnelTrendPoint[] {
  const buckets = new Map<string, FunnelTrendPoint>();

  for (const pt of daily) {
    const d = new Date(`${pt.date}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) continue;
    const dayOfWeek = d.getUTCDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(d);
    weekStart.setUTCDate(d.getUTCDate() + mondayOffset);
    const weekKey = weekStart.toISOString().slice(0, 10);

    const existing = buckets.get(weekKey) || {
      date: weekKey,
      label: `Wk ${formatIsoDateLabel(weekKey)}`,
      invitationOpened: 0,
      entryClicked: 0,
      challengeCompleted: 0,
      websiteEntered: 0,
      rsvpOpened: 0,
      rsvpSubmitted: 0
    };

    existing.invitationOpened += pt.invitationOpened;
    existing.entryClicked += pt.entryClicked;
    existing.challengeCompleted += pt.challengeCompleted;
    existing.websiteEntered += pt.websiteEntered;
    existing.rsvpOpened += pt.rsvpOpened;
    existing.rsvpSubmitted += pt.rsvpSubmitted;

    buckets.set(weekKey, existing);
  }

  return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function buildPeriodComparison(params: {
  enabled: boolean;
  currentRangeLabel: string;
  previousRangeLabel: string;
  currentEntrants: number;
  previousEntrants: number;
  currentWebsiteEntrants: number;
  previousWebsiteEntrants: number;
  currentRsvps: number;
  previousRsvps: number;
}): FunnelPeriodComparison | null {
  if (!params.enabled) return null;

  const currentConversionPct = computePercent(params.currentRsvps, params.currentEntrants);
  const previousConversionPct = computePercent(params.previousRsvps, params.previousEntrants);
  const conversionDeltaPts =
    currentConversionPct !== null && previousConversionPct !== null
      ? roundOneDecimal(currentConversionPct - previousConversionPct)
      : null;

  return {
    enabled: true,
    currentRangeLabel: params.currentRangeLabel,
    previousRangeLabel: params.previousRangeLabel,
    currentEntrants: params.currentEntrants,
    previousEntrants: params.previousEntrants,
    entrantsDeltaPct: computeRelativeDeltaPct(params.currentEntrants, params.previousEntrants),
    currentWebsiteEntrants: params.currentWebsiteEntrants,
    previousWebsiteEntrants: params.previousWebsiteEntrants,
    websiteEntrantsDeltaPct: computeRelativeDeltaPct(
      params.currentWebsiteEntrants,
      params.previousWebsiteEntrants
    ),
    currentRsvps: params.currentRsvps,
    previousRsvps: params.previousRsvps,
    rsvpsDeltaPct: computeRelativeDeltaPct(params.currentRsvps, params.previousRsvps),
    currentConversionPct,
    previousConversionPct,
    conversionDeltaPts
  };
}

// ---------------------------------------------------------------------------
// Deterministic Session-Isolated Ordered Event Sequence Attributor
// (Used to verify exact user/session attribution rules across all journey paths,
//  multi-session isolation, processing grace windows, and inter-stage timing.)
// ---------------------------------------------------------------------------
export interface OrderedJourneyEvent {
  userId: string;
  sessionId: string;
  timestampMs: number;
  eventName:
    | 'invitation_opened'
    | 'invitation_entry_click'
    | 'wedding_challenge_started'
    | 'wedding_challenge_completed'
    | 'wedding_challenge_skipped'
    | 'page_view'
    | 'rsvp_form_opened'
    | 'rsvp_submitted';
  pagePath?: string;
  interactionStatus?: 'started' | 'completed' | 'failed';
  isAdmin?: boolean;
}

export interface SessionJourneyAttribution {
  userId: string;
  sessionId: string;
  pathId: FunnelPathId;
  reachedStages: Partial<Record<FunnelStageKey, number>>; // stageKey -> earliest ordered timestampMs
  status: 'successful' | 'incomplete' | 'in_progress';
  challengeSkipped: boolean;
  challengeFailed: boolean;
  exitStageKey: FunnelStageKey | null;
}

export interface AttributedJourneyReport {
  sessions: SessionJourneyAttribution[];
  primaryFunnel: FunnelStageMetric[];
  paths: FunnelPathSummary[];
  dropOff: FunnelDropOffSummary;
}

export function attributeJourneysFromOrderedEvents(
  rawEvents: OrderedJourneyEvent[],
  options?: {
    nowMs?: number;
    processingGraceWindowMs?: number;
  }
): AttributedJourneyReport {
  const nowMs = options?.nowMs ?? Date.now();
  const graceMs = options?.processingGraceWindowMs ?? 30 * 60 * 1000;

  // Group strictly by (userId, sessionId) so separate sessions are NEVER combined
  const sessionMap = new Map<string, OrderedJourneyEvent[]>();
  for (const ev of rawEvents) {
    if (ev.isAdmin) continue;
    const key = `${ev.userId}::${ev.sessionId}`;
    const list = sessionMap.get(key) || [];
    list.push(ev);
    sessionMap.set(key, list);
  }

  const attributedSessions: SessionJourneyAttribution[] = [];

  for (const [, events] of sessionMap.entries()) {
    const sorted = [...events].sort((a, b) => a.timestampMs - b.timestampMs);
    const { userId, sessionId } = sorted[0];
    const latestEventMs = sorted[sorted.length - 1].timestampMs;

    const findAfter = (
      afterMs: number,
      predicate: (e: OrderedJourneyEvent) => boolean
    ): OrderedJourneyEvent | undefined =>
      sorted.find((e) => e.timestampMs >= afterMs && predicate(e));

    const inviteOpen = findAfter(0, (e) => e.eventName === 'invitation_opened');
    const isMainWebsitePageView = (e: OrderedJourneyEvent) =>
      e.eventName === 'page_view' && (e.pagePath === '/' || e.pagePath === '' || !e.pagePath);

    let pathId: FunnelPathId;
    const reached: Partial<Record<FunnelStageKey, number>> = {};
    let challengeSkipped = false;
    let challengeFailed = false;

    if (inviteOpen) {
      reached.invitation_opened = inviteOpen.timestampMs;

      const entryClick = findAfter(
        inviteOpen.timestampMs,
        (e) => e.eventName === 'invitation_entry_click'
      );
      if (entryClick) {
        reached.invitation_entry_click = entryClick.timestampMs;

        const challengePassed = findAfter(
          entryClick.timestampMs,
          (e) =>
            e.eventName === 'wedding_challenge_completed' &&
            e.interactionStatus === 'completed'
        );
        const challengeFailEvt = findAfter(
          entryClick.timestampMs,
          (e) =>
            e.eventName === 'wedding_challenge_completed' && e.interactionStatus === 'failed'
        );
        const skipEvt = findAfter(
          entryClick.timestampMs,
          (e) => e.eventName === 'wedding_challenge_skipped'
        );
        const websiteAfterEntry = findAfter(entryClick.timestampMs, isMainWebsitePageView);

        if (challengePassed) {
          pathId = 'full_journey';
          reached.wedding_challenge_completed = challengePassed.timestampMs;

          const websiteAfterChallenge = findAfter(
            challengePassed.timestampMs,
            isMainWebsitePageView
          );
          if (websiteAfterChallenge) {
            reached.main_website_entered = websiteAfterChallenge.timestampMs;
            const rsvpOpen = findAfter(
              websiteAfterChallenge.timestampMs,
              (e) => e.eventName === 'rsvp_form_opened'
            );
            if (rsvpOpen) {
              reached.rsvp_form_opened = rsvpOpen.timestampMs;
              const rsvpSub = findAfter(
                rsvpOpen.timestampMs,
                (e) => e.eventName === 'rsvp_submitted' && e.interactionStatus === 'completed'
              );
              if (rsvpSub) {
                reached.rsvp_submitted = rsvpSub.timestampMs;
              }
            }
          }
        } else if (skipEvt || (websiteAfterEntry && !challengeFailEvt)) {
          // Visitor skipped the challenge and entered the main website — NOT a failed challenge
          pathId = 'skip_challenge';
          challengeSkipped = true;
          if (websiteAfterEntry) {
            reached.main_website_entered = websiteAfterEntry.timestampMs;
            const rsvpOpen = findAfter(
              websiteAfterEntry.timestampMs,
              (e) => e.eventName === 'rsvp_form_opened'
            );
            if (rsvpOpen) {
              reached.rsvp_form_opened = rsvpOpen.timestampMs;
              const rsvpSub = findAfter(
                rsvpOpen.timestampMs,
                (e) => e.eventName === 'rsvp_submitted' && e.interactionStatus === 'completed'
              );
              if (rsvpSub) {
                reached.rsvp_submitted = rsvpSub.timestampMs;
              }
            }
          }
        } else {
          pathId = 'full_journey';
          challengeFailed = Boolean(challengeFailEvt);
        }
      } else {
        pathId = 'full_journey';
      }
    } else {
      // No invitation opened in this session — check direct main website entry
      const directWeb = findAfter(0, isMainWebsitePageView);
      if (!directWeb) {
        continue; // Session did not enter any tracked funnel entry point
      }
      pathId = 'direct_website';
      reached.main_website_entered = directWeb.timestampMs;

      const rsvpOpen = findAfter(
        directWeb.timestampMs,
        (e) => e.eventName === 'rsvp_form_opened'
      );
      if (rsvpOpen) {
        reached.rsvp_form_opened = rsvpOpen.timestampMs;
        const rsvpSub = findAfter(
          rsvpOpen.timestampMs,
          (e) => e.eventName === 'rsvp_submitted' && e.interactionStatus === 'completed'
        );
        if (rsvpSub) {
          reached.rsvp_submitted = rsvpSub.timestampMs;
        }
      }
    }

    const isSuccess = reached.rsvp_submitted !== undefined;
    const isWithinProcessingWindow = !isSuccess && nowMs - latestEventMs < graceMs;
    const status: SessionJourneyAttribution['status'] = isSuccess
      ? 'successful'
      : isWithinProcessingWindow
      ? 'in_progress'
      : 'incomplete';

    const stageOrder: FunnelStageKey[] =
      pathId === 'full_journey'
        ? [
            'invitation_opened',
            'invitation_entry_click',
            'wedding_challenge_completed',
            'main_website_entered',
            'rsvp_form_opened',
            'rsvp_submitted'
          ]
        : pathId === 'skip_challenge'
        ? [
            'invitation_opened',
            'invitation_entry_click',
            'main_website_entered',
            'rsvp_form_opened',
            'rsvp_submitted'
          ]
        : ['main_website_entered', 'rsvp_form_opened', 'rsvp_submitted'];

    let exitStageKey: FunnelStageKey | null = null;
    if (status === 'incomplete') {
      for (const k of stageOrder) {
        if (reached[k] !== undefined) exitStageKey = k;
      }
    }

    attributedSessions.push({
      userId,
      sessionId,
      pathId,
      reachedStages: reached,
      status,
      challengeSkipped,
      challengeFailed,
      exitStageKey
    });
  }

  const buildPathMetrics = (
    defs: FunnelStageDefinition[],
    matchingSessions: SessionJourneyAttribution[]
  ): FunnelStageMetric[] => {
    const userCounts: number[] = [];
    const sessionCounts: number[] = [];
    const avgElapsedSecs: Array<number | null> = [];

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      const usersSet = new Set<string>();
      let sessCount = 0;
      const durations: number[] = [];

      for (const s of matchingSessions) {
        const ts = s.reachedStages[def.stageKey];
        if (ts !== undefined) {
          usersSet.add(s.userId);
          sessCount += 1;
          if (i > 0) {
            const prevTs = s.reachedStages[defs[i - 1].stageKey];
            if (prevTs !== undefined && ts >= prevTs) {
              durations.push((ts - prevTs) / 1000);
            }
          }
        }
      }

      userCounts.push(usersSet.size);
      sessionCounts.push(sessCount);
      avgElapsedSecs.push(
        durations.length > 0
          ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
          : null
      );
    }

    return buildFunnelStageMetrics(defs, userCounts, {
      stageSessions: sessionCounts,
      avgSecondsFromPrevStage: avgElapsedSecs
    });
  };

  const fullSessions = attributedSessions.filter((s) => s.pathId === 'full_journey');
  const skipSessions = attributedSessions.filter((s) => s.pathId === 'skip_challenge');
  const directSessions = attributedSessions.filter((s) => s.pathId === 'direct_website');

  const fullStages = buildPathMetrics(PRIMARY_FUNNEL_STAGE_DEFS, fullSessions);
  const skipStages = buildPathMetrics(SKIP_CHALLENGE_STAGE_DEFS, skipSessions);
  const directStages = buildPathMetrics(DIRECT_WEBSITE_STAGE_DEFS, directSessions);

  // Total journey durations for completed sessions in full_journey
  const fullDurations = fullSessions
    .filter(
      (s) =>
        s.reachedStages.invitation_opened !== undefined &&
        s.reachedStages.rsvp_submitted !== undefined
    )
    .map(
      (s) =>
        ((s.reachedStages.rsvp_submitted as number) -
          (s.reachedStages.invitation_opened as number)) /
        1000
    );

  const avgTotalJourneySeconds =
    fullDurations.length > 0
      ? Math.round(fullDurations.reduce((a, b) => a + b, 0) / fullDurations.length)
      : null;

  const fullInProgress = fullSessions.filter((s) => s.status === 'in_progress').length;
  const allWebsiteUsers = new Set(
    attributedSessions
      .filter((s) => s.reachedStages.main_website_entered !== undefined)
      .map((s) => s.userId)
  ).size;
  const allWebsiteRsvpUsers = new Set(
    attributedSessions
      .filter(
        (s) =>
          s.reachedStages.main_website_entered !== undefined &&
          s.reachedStages.rsvp_submitted !== undefined
      )
      .map((s) => s.userId)
  ).size;

  const dropOff = computeDropOffSummary(fullStages, {
    directWebsiteUsers: allWebsiteUsers,
    directWebsiteRsvpSubmittedUsers: allWebsiteRsvpUsers,
    inProgressJourneys: fullInProgress,
    avgTotalJourneySeconds
  });

  const paths: FunnelPathSummary[] = [
    {
      pathId: 'full_journey',
      title: 'Invitation → Challenge → Main Website → RSVP',
      subtitle: 'Complete 6-stage wedding invitation & challenge journey',
      entryUsers: fullStages[0]?.uniqueUsers ?? 0,
      websiteUsers: fullStages[3]?.uniqueUsers ?? 0,
      rsvpOpenedUsers: fullStages[4]?.uniqueUsers ?? 0,
      rsvpSubmittedUsers: fullStages[5]?.uniqueUsers ?? 0,
      overallConversionPct: computePercent(
        fullStages[5]?.uniqueUsers ?? 0,
        fullStages[0]?.uniqueUsers ?? 0
      ),
      stages: fullStages,
      note: null
    },
    {
      pathId: 'skip_challenge',
      title: 'Invitation → Skip Challenge → Main Website → RSVP',
      subtitle: 'Guests who opened the invitation and bypassed the challenge',
      entryUsers: skipStages[0]?.uniqueUsers ?? 0,
      websiteUsers: skipStages[2]?.uniqueUsers ?? 0,
      rsvpOpenedUsers: skipStages[3]?.uniqueUsers ?? 0,
      rsvpSubmittedUsers: skipStages[4]?.uniqueUsers ?? 0,
      overallConversionPct: computePercent(
        skipStages[4]?.uniqueUsers ?? 0,
        skipStages[0]?.uniqueUsers ?? 0
      ),
      stages: skipStages,
      note: 'Tracked separately — skipped challenges are never counted as challenge failures.'
    },
    {
      pathId: 'direct_website',
      title: 'Direct Main Website Visit → RSVP',
      subtitle: 'Guests arriving straight at the wedding website without opening the invitation',
      entryUsers: directStages[0]?.uniqueUsers ?? 0,
      websiteUsers: directStages[0]?.uniqueUsers ?? 0,
      rsvpOpenedUsers: directStages[1]?.uniqueUsers ?? 0,
      rsvpSubmittedUsers: directStages[2]?.uniqueUsers ?? 0,
      overallConversionPct: computePercent(
        directStages[2]?.uniqueUsers ?? 0,
        directStages[0]?.uniqueUsers ?? 0
      ),
      stages: directStages,
      note: 'Direct website sessions are isolated from invitation-led journeys.'
    }
  ];

  return {
    sessions: attributedSessions,
    primaryFunnel: fullStages,
    paths,
    dropOff
  };
}
