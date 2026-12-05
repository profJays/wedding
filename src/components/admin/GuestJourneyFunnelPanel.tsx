import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  GitBranch,
  Info,
  Loader2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type {
  AnalyticsDateRange,
  AnalyticsFunnelReportData,
  FunnelPathSummary,
  FunnelStageMetric
} from '../../types';
import { fetchAdminAnalyticsFunnel } from '../../services/analyticsApi';

interface GuestJourneyFunnelPanelProps {
  range: AnalyticsDateRange;
  refreshNonce: number;
}

const STAGE_BAR_COLORS = [
  '#07543E',
  '#0A664B',
  '#2E6B4F',
  '#557249',
  '#8C8244',
  '#C5A04A'
];

function formatNumber(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return val.toLocaleString();
}

function formatPct(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return `${val.toFixed(1)}%`;
}

function formatDurationSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return 'Unavailable via GA4 API';
  }
  const rounded = Math.max(0, Math.round(seconds));
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

function formatDeltaPct(delta: number | null | undefined): string | null {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) return null;
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(1)}%`;
}

function formatDeltaPts(delta: number | null | undefined): string | null {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) return null;
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(1)} pts`;
}

function DeltaBadge({
  delta,
  unit = 'pct'
}: {
  delta: number | null | undefined;
  unit?: 'pct' | 'pts';
}) {
  const formatted = unit === 'pts' ? formatDeltaPts(delta) : formatDeltaPct(delta);
  if (!formatted || delta === null || delta === undefined) return null;

  const isPositive = delta > 0;
  const isNegative = delta < 0;

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded ${
        isPositive
          ? 'bg-emerald-50 text-[#07543E] border border-emerald-200'
          : isNegative
          ? 'bg-amber-50 text-amber-900 border border-amber-200'
          : 'bg-[#FAF7F0] text-[#737746] border border-[#07543E]/15'
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
      ) : isNegative ? (
        <ArrowDownRight className="w-3 h-3 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{formatted}</span>
    </span>
  );
}

function PathCard({ path }: { path: FunnelPathSummary }) {
  const accentClasses =
    path.pathId === 'full_journey'
      ? 'border-[#07543E]/25 bg-[#FFFDF8]'
      : path.pathId === 'skip_challenge'
      ? 'border-[#C5A04A]/40 bg-[#FFFDF8]'
      : 'border-[#737746]/30 bg-[#FFFDF8]';

  const badgeLabel =
    path.pathId === 'full_journey'
      ? 'Primary Invitation Path'
      : path.pathId === 'skip_challenge'
      ? 'Challenge Skipped (Not Failure)'
      : 'Direct Website Entry';

  const badgeClasses =
    path.pathId === 'full_journey'
      ? 'bg-[#07543E]/10 text-[#07543E]'
      : path.pathId === 'skip_challenge'
      ? 'bg-[#C5A04A]/18 text-[#7A5E19]'
      : 'bg-[#737746]/15 text-[#4C502E]';

  return (
    <div className={`p-5 rounded-xl border flex flex-col justify-between gap-4 ${accentClasses}`}>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span
              className={`inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${badgeClasses}`}
            >
              {badgeLabel}
            </span>
            <h4 className="font-serif text-base sm:text-lg font-semibold text-[#07543E] leading-snug">
              {path.title}
            </h4>
            <p className="text-xs text-[#262820]/70 leading-relaxed">{path.subtitle}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#737746]">
              Conversion
            </p>
            <p className="font-serif text-xl font-semibold text-[#07543E] tabular-nums">
              {formatPct(path.overallConversionPct)}
            </p>
          </div>
        </div>

        {/* Key Path Totals */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#07543E]/10">
          <div className="p-2.5 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10">
            <p className="text-[10px] uppercase tracking-wider text-[#737746] font-semibold">
              Entry Users
            </p>
            <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
              {formatNumber(path.entryUsers)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10">
            <p className="text-[10px] uppercase tracking-wider text-[#737746] font-semibold">
              Main Site
            </p>
            <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
              {formatNumber(path.websiteUsers)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10">
            <p className="text-[10px] uppercase tracking-wider text-[#737746] font-semibold">
              RSVP Opened
            </p>
            <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
              {formatNumber(path.rsvpOpenedUsers)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10">
            <p className="text-[10px] uppercase tracking-wider text-[#737746] font-semibold">
              RSVP Sent
            </p>
            <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
              {formatNumber(path.rsvpSubmittedUsers)}
            </p>
          </div>
        </div>

        {/* Ordered Stage Sequence */}
        {path.stages.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {path.stages.map((st, idx) => {
              const entryBase = Math.max(1, path.stages[0]?.uniqueUsers ?? 0);
              const users = st.uniqueUsers ?? 0;
              const widthPct =
                (path.stages[0]?.uniqueUsers ?? 0) > 0
                  ? Math.max(users > 0 ? 4 : 0, Math.min(100, Math.round((users / entryBase) * 100)))
                  : 0;
              return (
                <div key={`${path.pathId}-${st.stageKey}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#262820]/85 font-medium truncate">
                      {st.stepNumber}. {st.label}
                    </span>
                    <span className="tabular-nums text-[#07543E] font-semibold shrink-0">
                      {formatNumber(st.uniqueUsers)}
                      {idx > 0 && st.conversionFromPrevPct !== null && (
                        <span className="text-[11px] font-normal text-[#737746] ml-1.5">
                          ({formatPct(st.conversionFromPrevPct)})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#07543E]/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor:
                          path.pathId === 'skip_challenge'
                            ? '#C5A04A'
                            : path.pathId === 'direct_website'
                            ? '#737746'
                            : '#07543E'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {path.note && (
        <p className="text-[11px] text-[#262820]/70 leading-relaxed pt-2.5 border-t border-[#07543E]/10">
          {path.note}
        </p>
      )}
    </div>
  );
}

export const GuestJourneyFunnelPanel: React.FC<GuestJourneyFunnelPanelProps> = ({
  range,
  refreshNonce
}) => {
  const [funnel, setFunnel] = useState<AnalyticsFunnelReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [trendGranularity, setTrendGranularity] = useState<'daily' | 'weekly'>('daily');
  const [methodologyExpanded, setMethodologyExpanded] = useState<boolean>(false);

  const loadFunnel = useCallback(async (targetRange: AnalyticsDateRange, forceRefresh: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminAnalyticsFunnel(targetRange, forceRefresh);
      setFunnel(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load guest journey funnel analytics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFunnel(range, refreshNonce > 0);
  }, [range, refreshNonce, loadFunnel]);

  const activeTrends = useMemo(() => {
    if (!funnel || !funnel.available) return [];
    if (trendGranularity === 'weekly' && funnel.weeklyTrends.length > 0) {
      return funnel.weeklyTrends;
    }
    return funnel.dailyTrends;
  }, [funnel, trendGranularity]);

  const maxPrimaryUsers = useMemo(() => {
    if (!funnel?.primaryFunnel.length) return 0;
    return Math.max(0, ...funnel.primaryFunnel.map((s) => s.uniqueUsers ?? 0));
  }, [funnel]);

  if (loading && !funnel) {
    return (
      <div className="p-8 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="w-6 h-6 text-[#07543E] animate-spin" aria-hidden="true" />
        <p className="text-sm font-medium text-[#07543E]">
          Loading GA4 Guest Journey Funnel &amp; Attribution Analysis…
        </p>
        <p className="text-xs text-[#262820]/70">
          Querying ordered closed funnels across Property 566063593 (Africa/Lagos timezone)
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm flex items-start gap-3"
      >
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">Unable to Load Guest Journey Funnel</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!funnel || !funnel.available) {
    return (
      <div
        role="status"
        className="p-6 rounded-xl bg-[#FFFDF8] border border-[#C5A04A]/40 text-xs sm:text-sm text-[#262820] space-y-2"
      >
        <p className="font-serif text-lg font-semibold text-[#07543E]">
          Guest Journey Funnel Unavailable
        </p>
        <p className="text-[#262820]/80 leading-relaxed">
          {funnel?.dataStateMessage ||
            funnel?.status?.errorMessage ||
            'GA4 funnel reporting is currently unavailable. Check your GA4 Data API connection in the GA4 Setup drawer above.'}
        </p>
      </div>
    );
  }

  const { dropOff, comparison, primaryFunnel, paths } = funnel;
  const hasAnyPrimaryEntrants = (primaryFunnel[0]?.uniqueUsers ?? 0) > 0;

  return (
    <div className="space-y-6">
      {/* ====================================================================
          DATA STATE / PROCESSING GUARD / CUSTOM DIMENSION STATUS NOTICES
      ==================================================================== */}
      {funnel.dataState === 'processing_delay' && funnel.dataStateMessage && (
        <div
          role="status"
          className="p-4 sm:p-5 rounded-xl bg-[#FAF7F0] border border-[#C5A04A]/50 text-xs sm:text-sm text-[#262820] flex items-start gap-3 leading-relaxed"
        >
          <Clock className="w-4 h-4 text-[#C5A04A] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-[#07543E]">
              GA4 Funnel Tables Are Still Processing (Live Visitors Active)
            </p>
            <p className="text-[#262820]/85">{funnel.dataStateMessage}</p>
          </div>
        </div>
      )}

      {funnel.processingGuardActive && funnel.processingGuardMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-amber-50/80 border border-amber-300/70 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5 leading-relaxed"
        >
          <ShieldCheck className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Processing-Window Abandonment Guard Active</p>
            <p className="text-amber-950/85 mt-0.5">{funnel.processingGuardMessage}</p>
          </div>
        </div>
      )}

      {funnel.statusFilterMode === 'event_only_pre_registration' && (
        <div className="p-3.5 rounded-xl bg-[#FAF7F0] border border-[#07543E]/15 text-xs text-[#262820]/80 flex items-start gap-2.5 leading-relaxed">
          <Info className="w-4 h-4 text-[#737746] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Custom Dimension Transition Notice:</strong>{' '}
            <code className="font-mono text-[#07543E]">interaction_status</code> is registered in GA4
            Property 566063593 and is non-retroactive. While GA4 finishes batch processing
            post-registration events (4–24 hours), challenge and RSVP completion stages match on
            ordered <code className="font-mono">wedding_challenge_completed</code> and{' '}
            <code className="font-mono">rsvp_submitted</code> event names, then automatically tighten
            to <code className="font-mono">interaction_status = completed</code> once values populate.
          </p>
        </div>
      )}

      {/* ====================================================================
          SECTION 1: CONVERSION & DROP-OFF SUMMARY KPI CARDS
      ==================================================================== */}
      <section aria-label="Funnel Conversion Highlights">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* 1. Overall Invitation -> RSVP Conversion */}
          <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746]">
                Invitation → RSVP Conversion
              </p>
              <TrendingUp className="w-4 h-4 text-[#C5A04A] shrink-0" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <p className="font-serif text-3xl font-semibold text-[#07543E] tabular-nums">
                {formatPct(dropOff.overallInvitationToRsvpPct)}
              </p>
              {comparison?.enabled && (
                <DeltaBadge delta={comparison.conversionDeltaPts} unit="pts" />
              )}
            </div>
            <p className="text-xs text-[#262820]/70">
              Ordered 6-stage journey: {formatNumber(dropOff.successfulJourneys)} RSVPs from{' '}
              {formatNumber(primaryFunnel[0]?.uniqueUsers)} invitation openers
            </p>
          </div>

          {/* 2. Direct Main Website -> RSVP Conversion */}
          <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746]">
                Main Website → RSVP Conversion
              </p>
              <GitBranch className="w-4 h-4 text-[#07543E] shrink-0" aria-hidden="true" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#07543E] tabular-nums">
              {formatPct(dropOff.overallWebsiteToRsvpPct)}
            </p>
            <p className="text-xs text-[#262820]/70">
              Direct / general main website visitors reaching verified RSVP submission
            </p>
          </div>

          {/* 3. Successful vs Incomplete Journeys */}
          <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746]">
                Successful vs. Incomplete Journeys
              </p>
              <CheckCircle2 className="w-4 h-4 text-[#07543E] shrink-0" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-3">
              <div>
                <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#07543E] tabular-nums">
                  {formatNumber(dropOff.successfulJourneys)}
                </span>
                <span className="text-xs text-[#737746] ml-1 font-medium">completed</span>
              </div>
              <span className="text-[#262820]/30" aria-hidden="true">
                /
              </span>
              <div>
                <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#737746] tabular-nums">
                  {formatNumber(dropOff.incompleteJourneys)}
                </span>
                <span className="text-xs text-[#262820]/65 ml-1 font-medium">incomplete</span>
              </div>
            </div>
            <p className="text-xs text-[#262820]/70">
              {dropOff.inProgressJourneys && dropOff.inProgressJourneys > 0
                ? `${dropOff.inProgressJourneys.toLocaleString()} active guest(s) in last 30m (not marked abandoned)`
                : 'Invitation openers who completed RSVP vs. exited before submission'}
            </p>
          </div>

          {/* 4. Most Common Exit Stage */}
          <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746]">
                Most Common Exit Stage
              </p>
              <TrendingDown className="w-4 h-4 text-[#C5A04A] shrink-0" aria-hidden="true" />
            </div>
            {dropOff.mostCommonExitStage ? (
              <>
                <p className="font-serif text-xl font-semibold text-[#07543E] leading-snug">
                  {dropOff.mostCommonExitStage.label}
                </p>
                <p className="text-xs text-[#262820]/70 tabular-nums">
                  {dropOff.mostCommonExitStage.dropOffCount.toLocaleString()} guests exited (
                  {formatPct(dropOff.mostCommonExitStage.dropOffPct)} drop-off from prior step)
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-xl font-semibold text-[#262820]/50">
                  No Drop-Off Recorded
                </p>
                <p className="text-xs text-[#262820]/65">
                  Requires at least one recorded drop-off in the selected window
                </p>
              </>
            )}
          </div>

          {/* 5. Stage with Lowest Conversion */}
          <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746]">
                Lowest Conversion Stage
              </p>
              <Filter className="w-4 h-4 text-[#737746] shrink-0" aria-hidden="true" />
            </div>
            {dropOff.lowestConversionStage ? (
              <>
                <p className="font-serif text-xl font-semibold text-[#07543E] leading-snug">
                  {dropOff.lowestConversionStage.label}
                </p>
                <p className="text-xs text-[#262820]/70 tabular-nums">
                  {formatPct(dropOff.lowestConversionStage.conversionFromPrevPct)} continued from
                  previous stage
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-xl font-semibold text-[#262820]/50">
                  Insufficient Data
                </p>
                <p className="text-xs text-[#262820]/65">
                  Requires stage entrants in the selected reporting window
                </p>
              </>
            )}
          </div>

          {/* 6. Average Time Between Stages */}
          <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746]">
                Avg. Time Between Stages
              </p>
              <Clock className="w-4 h-4 text-[#737746] shrink-0" aria-hidden="true" />
            </div>
            <p className="font-serif text-lg sm:text-xl font-semibold text-[#262820]/75 leading-snug">
              {formatDurationSeconds(dropOff.avgTotalJourneySeconds)}
            </p>
            <p className="text-xs text-[#262820]/65 leading-relaxed">
              GA4 Data API REST endpoints do not export elapsed inter-step duration (viewable in GA4
              Web UI Funnel Exploration or BigQuery).
            </p>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 2: VISUAL 6-STAGE GUEST JOURNEY FUNNEL + STAGE TABLE
      ==================================================================== */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#07543E]/10 pb-4">
          <div className="space-y-1">
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#07543E]">
              6-Stage Guest Journey Funnel
            </h3>
            <p className="text-xs sm:text-sm text-[#262820]/75">
              Closed user-sequenced GA4 funnel (<code className="font-mono text-xs">v1alpha:runFunnelReport</code>) with 30-minute step continuity — unrelated event totals are never divided.
            </p>
          </div>
          {funnel.dateRangeApplied && (
            <span className="text-xs font-medium text-[#737746] tabular-nums shrink-0">
              {funnel.dateRangeApplied.resolvedStartDate} → {funnel.dateRangeApplied.resolvedEndDate}{' '}
              ({funnel.propertyTimeZone || 'Africa/Lagos'})
            </span>
          )}
        </div>

        {/* Visual Tapered Funnel Bars */}
        {!hasAnyPrimaryEntrants ? (
          <div className="p-6 rounded-xl bg-[#FAF7F0] border border-[#07543E]/12 text-center space-y-2">
            <Users className="w-6 h-6 text-[#737746] mx-auto" aria-hidden="true" />
            <p className="font-serif text-lg font-semibold text-[#07543E]">
              No Completed Invitation Funnel Entrants in This Date Range
            </p>
            <p className="text-xs sm:text-sm text-[#262820]/75 max-w-xl mx-auto leading-relaxed">
              Try expanding to <strong>Last 30 Days</strong> or <strong>All Time</strong>, or inspect
              the <strong>Direct Main Website Visit → RSVP</strong> path below for guests who landed
              directly on the main website.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {primaryFunnel.map((stage: FunnelStageMetric, idx: number) => {
              const users = stage.uniqueUsers ?? 0;
              const barPct =
                maxPrimaryUsers > 0
                  ? Math.max(users > 0 ? 5 : 0, Math.round((users / maxPrimaryUsers) * 100))
                  : 0;
              const color = STAGE_BAR_COLORS[idx] || '#07543E';

              return (
                <div
                  key={stage.stageKey}
                  className="p-3.5 sm:p-4 rounded-xl bg-[#FAF7F0]/75 border border-[#07543E]/12 space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        {stage.stepNumber}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#07543E] truncate">
                          {stage.label}
                        </p>
                        <p className="text-[11px] font-mono text-[#737746] truncate">
                          {stage.eventName}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-serif text-lg font-semibold text-[#07543E]">
                          {formatNumber(stage.uniqueUsers)}
                        </span>
                        <span className="text-[#262820]/65">unique users</span>
                        {comparison?.enabled && <DeltaBadge delta={stage.deltaUsersPct} />}
                      </div>

                      {idx > 0 && (
                        <>
                          <span className="text-[#07543E]/25" aria-hidden="true">
                            |
                          </span>
                          <span className="font-semibold text-[#07543E]">
                            {formatPct(stage.conversionFromPrevPct)}
                            <span className="font-normal text-[#262820]/65 ml-1">from prev</span>
                          </span>
                          <span className="text-[#07543E]/25" aria-hidden="true">
                            |
                          </span>
                          <span className="text-amber-900 font-medium">
                            {stage.dropOffCount !== null
                              ? `-${stage.dropOffCount.toLocaleString()} (${formatPct(
                                  stage.dropOffPct
                                )})`
                              : '—'}{' '}
                            <span className="text-[#262820]/60 font-normal">drop-off</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Proportional Visual Funnel Bar */}
                  <div className="h-3 rounded-full bg-[#07543E]/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${barPct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Detailed Stage-by-Stage Table */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#07543E]/15 text-[11px] uppercase tracking-wider text-[#737746]">
                <th className="py-2.5 px-3 font-semibold">Funnel Stage</th>
                <th className="py-2.5 px-3 font-semibold text-right">Unique Users</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  Stage Sessions*
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">Conv. vs Prev</th>
                <th className="py-2.5 px-3 font-semibold text-right">Drop-Off</th>
                <th className="py-2.5 px-3 font-semibold text-right">Drop-Off %</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#07543E]/10">
              {primaryFunnel.map((stage, idx) => (
                <tr key={`row-${stage.stageKey}`} className="hover:bg-[#FAF7F0]/60">
                  <td className="py-3 px-3">
                    <p className="font-semibold text-[#07543E]">
                      {stage.stepNumber}. {stage.label}
                    </p>
                    <code className="text-[11px] font-mono text-[#737746]">{stage.eventName}</code>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#07543E]">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <span>{formatNumber(stage.uniqueUsers)}</span>
                      {comparison?.enabled && <DeltaBadge delta={stage.deltaUsersPct} />}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#262820]/80">
                    {formatNumber(stage.stageSessions)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#07543E]">
                    {idx === 0 ? '100.0% (Entry)' : formatPct(stage.conversionFromPrevPct)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#262820]/80">
                    {idx === 0 ? '—' : formatNumber(stage.dropOffCount)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-amber-900 font-medium">
                    {idx === 0 ? '—' : formatPct(stage.dropOffPct)}
                  </td>
                  <td className="py-3 px-3 text-right text-xs text-[#262820]/60">
                    {idx === 0
                      ? '—'
                      : stage.avgSecondsFromPrevStage !== null
                      ? formatDurationSeconds(stage.avgSecondsFromPrevStage)
                      : 'N/A (GA4 API)'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-[#262820]/65 mt-2.5 leading-relaxed">
            * <strong>Stage Sessions</strong> shows total sessions in which each event occurred (via
            GA4 <code className="font-mono">v1beta:runReport</code>) for volume context, including
            direct or repeat sessions. Conversion rates and drop-offs are strictly calculated from
            ordered, user-sequenced <strong>Unique Users</strong> inside the closed{' '}
            <code className="font-mono">v1alpha:runFunnelReport</code> funnel.
          </p>
        </div>
      </section>

      {/* ====================================================================
          SECTION 3: JOURNEY PATH COMPARISON (3 SEPARATE PATHS)
      ==================================================================== */}
      <section className="space-y-4" aria-label="Journey Path Comparison">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#07543E]">
              Guest Journey Paths
            </h3>
            <p className="text-xs sm:text-sm text-[#262820]/75">
              Separate attribution paths so direct website visitors and guests who skip the wedding
              challenge are never miscounted as challenge failures.
            </p>
          </div>
          {funnel.challengeSkippedEventCount !== null && (
            <span className="text-xs font-medium text-[#737746] bg-[#FAF7F0] border border-[#C5A04A]/40 px-3 py-1.5 rounded-lg shrink-0 tabular-nums">
              Explicit Skip Events Recorded: {funnel.challengeSkippedEventCount.toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {paths.map((path) => (
            <PathCard key={path.pathId} path={path} />
          ))}
        </div>
      </section>

      {/* ====================================================================
          SECTION 4: DAILY / WEEKLY FUNNEL TRENDS & PERIOD COMPARISON
      ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Daily / Weekly Trend Chart (2 cols on xl) */}
        <section className="xl:col-span-2 p-5 sm:p-6 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="font-serif text-xl font-semibold text-[#07543E]">
                Funnel Progression Trends
              </h3>
              <p className="text-xs text-[#262820]/70">
                Daily or weekly ordered funnel progression across the 6 guest journey stages
              </p>
            </div>
            <div
              role="group"
              aria-label="Funnel trend granularity"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#FAF7F0] border border-[#07543E]/12 self-start sm:self-auto"
            >
              {(['daily', 'weekly'] as const).map((gran) => (
                <button
                  key={gran}
                  type="button"
                  onClick={() => setTrendGranularity(gran)}
                  aria-pressed={trendGranularity === gran}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    trendGranularity === gran
                      ? 'bg-[#07543E] text-white'
                      : 'text-[#262820]/75 hover:text-[#07543E] hover:bg-white'
                  }`}
                >
                  {gran}
                </button>
              ))}
            </div>
          </div>

          {activeTrends.length === 0 ? (
            <div className="h-64 rounded-xl bg-[#FAF7F0] border border-[#07543E]/10 flex flex-col items-center justify-center text-center p-6 space-y-1.5">
              <p className="font-serif text-base font-semibold text-[#07543E]">
                No Trended Funnel Activity in This Window
              </p>
              <p className="text-xs text-[#262820]/70 max-w-md">
                GA4 trended funnel points appear once guests enter the invitation funnel and standard
                processing completes.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activeTrends}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#07543E" strokeOpacity={0.1} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#262820' }}
                    axisLine={{ stroke: '#07543E', strokeOpacity: 0.2 }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#262820' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFDF8',
                      borderColor: 'rgba(7, 84, 62, 0.2)',
                      borderRadius: '0.75rem',
                      fontSize: '12px'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="invitationOpened"
                    name="1. Invite Opened"
                    stroke="#07543E"
                    fill="#07543E"
                    fillOpacity={0.14}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="entryClicked"
                    name="2. Entry Clicked"
                    stroke="#0A6E52"
                    fill="#0A6E52"
                    fillOpacity={0.1}
                    strokeWidth={1.75}
                  />
                  <Area
                    type="monotone"
                    dataKey="challengeCompleted"
                    name="3. Challenge Done"
                    stroke="#737746"
                    fill="#737746"
                    fillOpacity={0.1}
                    strokeWidth={1.75}
                  />
                  <Area
                    type="monotone"
                    dataKey="websiteEntered"
                    name="4. Main Website"
                    stroke="#A68334"
                    fill="#A68334"
                    fillOpacity={0.08}
                    strokeWidth={1.75}
                  />
                  <Area
                    type="monotone"
                    dataKey="rsvpOpened"
                    name="5. RSVP Opened"
                    stroke="#C5A04A"
                    fill="#C5A04A"
                    fillOpacity={0.08}
                    strokeWidth={1.75}
                  />
                  <Area
                    type="monotone"
                    dataKey="rsvpSubmitted"
                    name="6. RSVP Sent"
                    stroke="#053829"
                    fill="#053829"
                    fillOpacity={0.18}
                    strokeWidth={2.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Period-over-Period Comparison Card */}
        <section className="p-5 sm:p-6 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-serif text-xl font-semibold text-[#07543E]">
              Period Comparison
            </h3>
            <p className="text-xs text-[#262820]/70">
              Compares the active date window against the immediately preceding window in{' '}
              {funnel.propertyTimeZone || 'Africa/Lagos'}.
            </p>
          </div>

          {!comparison || !comparison.enabled ? (
            <div className="p-4 rounded-xl bg-[#FAF7F0] border border-[#07543E]/12 text-xs text-[#262820]/75 leading-relaxed">
              Period-over-period comparison is available for <strong>Today</strong>,{' '}
              <strong>Last 7 Days</strong>, and <strong>Last 30 Days</strong>. Switch from{' '}
              <strong>All Time</strong> to compare consecutive windows.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#737746] bg-[#FAF7F0] px-3 py-2 rounded-lg border border-[#07543E]/10">
                <span className="font-semibold text-[#07543E] truncate">
                  {comparison.currentRangeLabel}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">vs. {comparison.previousRangeLabel}</span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[#737746] font-semibold uppercase text-[10px] tracking-wider">
                      Invitation Entrants
                    </p>
                    <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
                      {comparison.currentEntrants.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-[#262820]/60">
                        (prev {comparison.previousEntrants.toLocaleString()})
                      </span>
                    </p>
                  </div>
                  <DeltaBadge delta={comparison.entrantsDeltaPct} />
                </div>

                <div className="p-3 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[#737746] font-semibold uppercase text-[10px] tracking-wider">
                      Main Website Entrants
                    </p>
                    <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
                      {comparison.currentWebsiteEntrants.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-[#262820]/60">
                        (prev {comparison.previousWebsiteEntrants.toLocaleString()})
                      </span>
                    </p>
                  </div>
                  <DeltaBadge delta={comparison.websiteEntrantsDeltaPct} />
                </div>

                <div className="p-3 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[#737746] font-semibold uppercase text-[10px] tracking-wider">
                      RSVPs Submitted
                    </p>
                    <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
                      {comparison.currentRsvps.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-[#262820]/60">
                        (prev {comparison.previousRsvps.toLocaleString()})
                      </span>
                    </p>
                  </div>
                  <DeltaBadge delta={comparison.rsvpsDeltaPct} />
                </div>

                <div className="p-3 rounded-lg bg-[#FAF7F0] border border-[#07543E]/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[#737746] font-semibold uppercase text-[10px] tracking-wider">
                      Invite → RSVP Conversion
                    </p>
                    <p className="text-sm font-semibold text-[#07543E] tabular-nums mt-0.5">
                      {formatPct(comparison.currentConversionPct)}{' '}
                      <span className="text-xs font-normal text-[#262820]/60">
                        (prev {formatPct(comparison.previousConversionPct)})
                      </span>
                    </p>
                  </div>
                  <DeltaBadge delta={comparison.conversionDeltaPts} unit="pts" />
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#262820]/65 pt-2 border-t border-[#07543E]/10">
            Admin sessions remain permanently excluded from all comparison windows.
          </p>
        </section>
      </div>

      {/* ====================================================================
          SECTION 5: ATTRIBUTION METHODOLOGY & GA4 API LIMITATIONS
      ==================================================================== */}
      <section className="p-4 sm:p-5 rounded-xl bg-[#FAF7F0] border border-[#07543E]/15 space-y-3">
        <button
          type="button"
          onClick={() => setMethodologyExpanded((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#C5A04A] shrink-0" aria-hidden="true" />
            <span className="font-serif text-base font-semibold text-[#07543E]">
              Funnel Attribution Methodology &amp; GA4 Data API Notes
            </span>
          </div>
          {methodologyExpanded ? (
            <ChevronUp className="w-4 h-4 text-[#07543E] shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#07543E] shrink-0" aria-hidden="true" />
          )}
        </button>

        {methodologyExpanded && (
          <div className="pt-2 border-t border-[#07543E]/10 space-y-3 text-xs text-[#262820]/80 leading-relaxed">
            <p>{funnel.attributionMethodology}</p>
            <div className="space-y-1.5">
              <p className="font-semibold text-[#07543E]">Documented GA4 Data API Limitations:</p>
              <ul className="list-disc pl-5 space-y-1">
                {funnel.limitations.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
