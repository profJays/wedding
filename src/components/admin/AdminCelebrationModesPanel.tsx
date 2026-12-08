import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Clock,
  Eye,
  Calendar,
  Save,
  RotateCcw,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink
} from 'lucide-react';
import {
  CelebrationModeId,
  CelebrationModeSettings,
  CelebrationPreviewMode,
  SiteContentData
} from '../../types';
import {
  CELEBRATION_MODE_CATALOG,
  DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS,
  DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO,
  DEFAULT_EVENING_TRANSITION_EPOCH_MS,
  DEFAULT_EVENING_TRANSITION_ISO,
  DEFAULT_THANK_YOU_HEADING,
  DEFAULT_THANK_YOU_MESSAGE,
  ResolvedCelebrationState,
  formatWatDateTimeDisplay,
  formatWatShortDisplay,
  isUsingLegacyGalleryUnlockTimestamp,
  isoToWatDateTimeLocal,
  parseWatDateTimeToEpochMs,
  sanitizeCelebrationModeSettings,
  watDateTimeLocalToIso
} from '../../utils/celebrationModes';
import {
  getHeroResponsiveObjectPositionClass,
  getImageFitClass,
  resolveWebsiteImageSlot
} from '../../utils/websiteImages';

interface AdminCelebrationModesPanelProps {
  siteContent: SiteContentData;
  celebrationState: ResolvedCelebrationState;
  adminPreviewMode: CelebrationPreviewMode;
  savingContent: boolean;
  onPreviewMode: (
    mode: CelebrationPreviewMode,
    options?: { navigateToWebsite?: boolean }
  ) => void;
  onSaveSettings: (
    nextSettings: CelebrationModeSettings
  ) => Promise<void>;
  onOpenWebsiteImages: () => void;
}

export const AdminCelebrationModesPanel: React.FC<AdminCelebrationModesPanelProps> = ({
  siteContent,
  celebrationState,
  adminPreviewMode,
  savingContent,
  onPreviewMode,
  onSaveSettings,
  onOpenWebsiteImages
}) => {
  const initialSanitized = sanitizeCelebrationModeSettings(
    siteContent.celebrationModes,
    siteContent.galleryUnlockISO
  );

  const [autoTransitionsEnabled, setAutoTransitionsEnabled] = useState<boolean>(
    initialSanitized.autoTransitionsEnabled
  );
  const [earlyUnlockLocal, setEarlyUnlockLocal] = useState<string>(() =>
    isoToWatDateTimeLocal(
      initialSanitized.earlyCelebrationUnlockISO,
      DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS
    )
  );
  const [eveningTransitionLocal, setEveningTransitionLocal] = useState<string>(() =>
    isoToWatDateTimeLocal(
      initialSanitized.eveningTransitionISO,
      DEFAULT_EVENING_TRANSITION_EPOCH_MS
    )
  );
  const [thankYouHeading, setThankYouHeading] = useState<string>(
    initialSanitized.thankYouHeading
  );
  const [thankYouMessage, setThankYouMessage] = useState<string>(
    initialSanitized.thankYouMessage
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    const fresh = sanitizeCelebrationModeSettings(
      siteContent.celebrationModes,
      siteContent.galleryUnlockISO
    );
    setAutoTransitionsEnabled(fresh.autoTransitionsEnabled);
    setEarlyUnlockLocal(
      isoToWatDateTimeLocal(
        fresh.earlyCelebrationUnlockISO,
        DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS
      )
    );
    setEveningTransitionLocal(
      isoToWatDateTimeLocal(
        fresh.eveningTransitionISO,
        DEFAULT_EVENING_TRANSITION_EPOCH_MS
      )
    );
    setThankYouHeading(fresh.thankYouHeading);
    setThankYouMessage(fresh.thankYouMessage);
  }, [siteContent.celebrationModes, siteContent.galleryUnlockISO]);

  const thankYouImage = resolveWebsiteImageSlot(siteContent, 'thankyou');
  const hasDedicatedThankYouPhoto = Boolean(siteContent.sectionImages?.thankyou?.fileUrl);
  const needsLegacyUnlockSync = isUsingLegacyGalleryUnlockTimestamp(siteContent);

  const buildDraftSettings = (): CelebrationModeSettings => ({
    autoTransitionsEnabled,
    earlyCelebrationUnlockISO: watDateTimeLocalToIso(
      earlyUnlockLocal,
      DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO
    ),
    eveningTransitionISO: watDateTimeLocalToIso(
      eveningTransitionLocal,
      DEFAULT_EVENING_TRANSITION_ISO
    ),
    thankYouHeading: thankYouHeading.trim() || DEFAULT_THANK_YOU_HEADING,
    thankYouMessage: thankYouMessage.trim() || DEFAULT_THANK_YOU_MESSAGE
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const draft = buildDraftSettings();
    const earlyMs = parseWatDateTimeToEpochMs(
      draft.earlyCelebrationUnlockISO,
      DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS
    );
    const eveningMs = parseWatDateTimeToEpochMs(
      draft.eveningTransitionISO,
      DEFAULT_EVENING_TRANSITION_EPOCH_MS
    );

    if (eveningMs <= earlyMs) {
      setValidationError(
        'The Saturday evening transition time must be later than the Friday gallery unlock time.'
      );
      return;
    }

    await onSaveSettings(draft);
  };

  const handleQuickSyncFridayUnlock = async () => {
    setValidationError(null);
    const draft = buildDraftSettings();
    await onSaveSettings({
      ...draft,
      earlyCelebrationUnlockISO: DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO
    });
  };

  const timelineStops: Array<{
    id: CelebrationModeId;
    title: string;
    timeLabel: string;
    detail: string;
  }> = [
    {
      id: 'countdown',
      title: '1. Countdown Mode',
      timeLabel: `Until ${formatWatShortDisplay(celebrationState.boundaries.earlyUnlockMs)}`,
      detail: 'Standard welcome homepage & live WAT countdown targeting 12 Dec 2026 at 10:00 AM.'
    },
    {
      id: 'early_celebration',
      title: '2. Early Celebration & Gallery Access',
      timeLabel: formatWatShortDisplay(celebrationState.boundaries.earlyUnlockMs),
      detail: 'Unlocks guest photo/video uploads, displays the celebration banner, keeps ceremony countdown.'
    },
    {
      id: 'wedding_day_pre_ceremony',
      title: '3. Wedding Day (Pre-Ceremony)',
      timeLabel: formatWatShortDisplay(celebrationState.boundaries.weddingDayStartMs),
      detail: '"IT\'S OUR WEDDING DAY!" hero, 12.12.2026, ceremony guide, subtle pre-10 AM timer & gallery.'
    },
    {
      id: 'wedding_day_ceremony',
      title: '4. Wedding Day (Ceremony & Celebration)',
      timeLabel: formatWatShortDisplay(celebrationState.boundaries.ceremonyStartMs),
      detail: 'Replaces ceremony countdown with "Today, we\'re celebrating forever." and spotlights uploads.'
    },
    {
      id: 'thank_you',
      title: '5. Thank-You & Wedding Memories Mode',
      timeLabel: formatWatShortDisplay(celebrationState.boundaries.eveningTransitionMs),
      detail: 'Thank-You hero becomes main landing section with Wedding Gallery immediately beneath it.'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header & Current Live WAT Status */}
      <section className="p-6 sm:p-8 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-[#07543E]/10 pb-5">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[#C5A04A] mt-1 shrink-0" />
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#07543E]">
                Date-Driven Wedding Celebration Modes
              </h2>
              <p className="text-xs sm:text-sm text-[#262820]/75 mt-1 leading-relaxed max-w-2xl">
                Automatically transitions your website from Countdown Mode to Friday Early Celebration, Wedding Day Mode, and Saturday Evening Thank-You &amp; Memories Mode using <strong>Africa/Lagos (WAT, UTC+1)</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#07543E] text-white text-xs font-semibold uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-[#F3E5AB]" />
              <span>Live Public Mode: {celebrationState.liveMeta.shortLabel}</span>
            </span>
            <p className="text-xs text-[#262820]/70 tabular-nums">
              Current WAT: {formatWatDateTimeDisplay(celebrationState.actualNowMs, { includeSeconds: true })}
            </p>
          </div>
        </div>

        {/* One-click sync notice if Firestore still holds legacy midnight Dec 12 unlock */}
        {needsLegacyUnlockSync && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Gallery server unlock is still saved at the previous midnight (12 Dec 00:00 WAT) timestamp.
                </p>
                <p className="text-xs text-amber-900/85 mt-0.5">
                  Click below to save the new Friday, 11 December 2026 at 12:00 PM WAT early-celebration unlock time to Firestore so both the website and upload server stay in sync.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleQuickSyncFridayUnlock()}
              disabled={savingContent}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-lg bg-[#07543E] hover:bg-[#073B2B] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer shrink-0"
            >
              {savingContent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[#F3E5AB]" />}
              <span>Sync Friday 12:00 PM WAT</span>
            </button>
          </div>
        )}

        {/* 5-Stage Timeline Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {timelineStops.map((stop) => {
            const isLive = celebrationState.liveMode === stop.id;
            const isPreviewed = celebrationState.isPreview && celebrationState.mode === stop.id;
            return (
              <div
                key={stop.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  isLive
                    ? 'bg-[#07543E]/8 border-[#07543E]/40'
                    : isPreviewed
                    ? 'bg-[#C5A04A]/15 border-[#C5A04A]'
                    : 'bg-[#FAF7F0] border-[#07543E]/12'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-[#07543E]">{stop.title}</span>
                  {isLive && (
                    <span className="px-1.5 py-0.5 rounded bg-[#07543E] text-white text-[10px] font-bold uppercase">
                      Live
                    </span>
                  )}
                  {!isLive && isPreviewed && (
                    <span className="px-1.5 py-0.5 rounded bg-[#C5A04A] text-[#073B2B] text-[10px] font-bold uppercase">
                      Preview
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[#737746] mb-1.5">
                  {stop.timeLabel}
                </p>
                <p className="text-xs text-[#262820]/75 leading-relaxed">{stop.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Safe Admin-Only Preview & Pre-Unlock Upload Testing */}
      <section className="p-6 sm:p-8 rounded-xl bg-[#FFFDF8] border border-[#C5A04A]/40 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#07543E]/10 pb-4">
          <div className="flex items-start gap-3">
            <Eye className="w-5 h-5 text-[#07543E] mt-1 shrink-0" />
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#07543E]">
                Safe Admin Mode Preview &amp; Upload Testing
              </h3>
              <p className="text-xs sm:text-sm text-[#262820]/75 mt-1 leading-relaxed">
                Preview every phase on the live website safely. Previews apply <strong>only to your authenticated admin browser session</strong> and never affect ordinary guests or modify your wedding date.
              </p>
            </div>
          </div>

          {adminPreviewMode !== 'live' && (
            <button
              type="button"
              onClick={() => onPreviewMode('live')}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-lg border border-[#07543E]/30 bg-white hover:bg-[#FAF7F0] text-[#07543E] text-xs font-semibold uppercase tracking-wider cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Exit Preview (Back to Live)</span>
            </button>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#073B2B]/6 border border-[#07543E]/15 text-xs sm:text-sm text-[#262820]/85 flex items-start gap-2.5 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#07543E] shrink-0 mt-0.5" />
          <span>
            <strong>Safe Pre-Unlock Gallery Testing:</strong> Selecting <em>Early Celebration</em>, <em>Wedding Day</em>, or <em>Thank-You &amp; Gallery Mode</em> unlocks the guest upload form in <strong>Admin Safe Upload Test Mode</strong> so you can test photo/video selection, progress bars, validation, and moderation before Friday. Any test files enter the <strong>Pending Moderation</strong> queue and will never auto-publish.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CELEBRATION_MODE_CATALOG.map((item) => {
            const isSelected = adminPreviewMode === item.id;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#073B2B] text-[#FAF7F0] border-[#C5A04A]'
                    : 'bg-[#FAF7F0] text-[#262820] border-[#07543E]/15'
                }`}
              >
                <div className="space-y-1">
                  <p
                    className={`text-xs font-bold uppercase tracking-wider ${
                      isSelected ? 'text-[#F3E5AB]' : 'text-[#07543E]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p
                    className={`text-[11px] font-medium ${
                      isSelected ? 'text-[#FAF7F0]/80' : 'text-[#737746]'
                    }`}
                  >
                    {item.scheduleSummary}
                  </p>
                  <p
                    className={`text-xs leading-relaxed pt-1 ${
                      isSelected ? 'text-[#FAF7F0]/85' : 'text-[#262820]/75'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onPreviewMode(item.id, { navigateToWebsite: true })
                  }
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[42px] rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#C5A04A] hover:bg-[#D4B05B] text-[#073B2B]'
                      : 'bg-[#07543E] hover:bg-[#073B2B] text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isSelected ? 'Viewing in Preview' : `Preview ${item.shortLabel}`}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Schedule Configuration & Editable Thank-You Copy */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="p-6 sm:p-8 rounded-xl bg-[#FFFDF8] border border-[#07543E]/15 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#07543E]/10 pb-4">
          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 text-[#07543E] mt-1 shrink-0" />
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#07543E]">
                Transition Schedule &amp; Thank-You Content
              </h3>
              <p className="text-xs sm:text-sm text-[#262820]/75 mt-0.5">
                All timestamps below are strictly saved and evaluated in <strong>Africa/Lagos (WAT, UTC+1)</strong>.
              </p>
            </div>
          </div>

          {/* Automatic Transitions Master Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={autoTransitionsEnabled}
            onClick={() => setAutoTransitionsEnabled((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg border text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0 ${
              autoTransitionsEnabled
                ? 'bg-[#07543E] text-white border-[#07543E]'
                : 'bg-white text-[#262820]/75 border-[#07543E]/25'
            }`}
          >
            <span>
              {autoTransitionsEnabled
                ? 'Auto Transitions: ON'
                : 'Auto Transitions: OFF'}
            </span>
          </button>
        </div>

        {!autoTransitionsEnabled && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Automatic date-based transitions are currently disabled. Public visitors will remain in Countdown Mode until you re-enable automatic transitions.
            </span>
          </div>
        )}

        {validationError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Schedule Inputs (WAT) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl bg-[#FAF7F0] border border-[#07543E]/12 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="celebration-early-unlock"
                className="text-xs font-semibold uppercase tracking-wider text-[#07543E]"
              >
                Friday Gallery &amp; Upload Unlock (WAT)
              </label>
              <button
                type="button"
                onClick={() =>
                  setEarlyUnlockLocal(
                    isoToWatDateTimeLocal(
                      DEFAULT_EARLY_CELEBRATION_UNLOCK_ISO,
                      DEFAULT_EARLY_CELEBRATION_UNLOCK_EPOCH_MS
                    )
                  )
                }
                className="text-[11px] font-semibold text-[#737746] hover:text-[#07543E] underline cursor-pointer"
              >
                Reset Default
              </button>
            </div>
            <input
              id="celebration-early-unlock"
              type="datetime-local"
              value={earlyUnlockLocal}
              onChange={(e) => setEarlyUnlockLocal(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-[#07543E]/20 bg-white focus:outline-none focus:border-[#07543E]"
            />
            <p className="text-xs text-[#262820]/70">
              Default: Friday, 11 December 2026 at 12:00 PM WAT. Automatically syncs Firestore and server upload unlock time.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F0] border border-[#07543E]/12 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="celebration-evening-transition"
                className="text-xs font-semibold uppercase tracking-wider text-[#07543E]"
              >
                Saturday Evening Transition (WAT)
              </label>
              <button
                type="button"
                onClick={() =>
                  setEveningTransitionLocal(
                    isoToWatDateTimeLocal(
                      DEFAULT_EVENING_TRANSITION_ISO,
                      DEFAULT_EVENING_TRANSITION_EPOCH_MS
                    )
                  )
                }
                className="text-[11px] font-semibold text-[#737746] hover:text-[#07543E] underline cursor-pointer"
              >
                Reset Default
              </button>
            </div>
            <input
              id="celebration-evening-transition"
              type="datetime-local"
              value={eveningTransitionLocal}
              onChange={(e) => setEveningTransitionLocal(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-[#07543E]/20 bg-white focus:outline-none focus:border-[#07543E]"
            />
            <p className="text-xs text-[#262820]/70">
              Default: Saturday, 12 December 2026 at 6:00 PM WAT. Transitions the homepage to Thank-You &amp; Wedding Memories Mode.
            </p>
          </div>
        </div>

        {/* Editable Thank-You Heading & Message */}
        <div className="pt-4 border-t border-[#07543E]/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-serif text-xl font-semibold text-[#07543E]">
              Thank-You Hero Copy (Post-Event Mode)
            </h4>
            <button
              type="button"
              onClick={() => {
                setThankYouHeading(DEFAULT_THANK_YOU_HEADING);
                setThankYouMessage(DEFAULT_THANK_YOU_MESSAGE);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#737746] hover:text-[#07543E] underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Default Thank-You Copy</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="celebration-thankyou-heading"
              className="block text-xs font-semibold uppercase tracking-wider text-[#07543E] mb-1.5"
            >
              Thank-You Hero Heading
            </label>
            <input
              id="celebration-thankyou-heading"
              type="text"
              maxLength={140}
              value={thankYouHeading}
              onChange={(e) => setThankYouHeading(e.target.value)}
              placeholder={DEFAULT_THANK_YOU_HEADING}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-[#07543E]/20 bg-white focus:outline-none focus:border-[#07543E]"
            />
          </div>

          <div>
            <label
              htmlFor="celebration-thankyou-message"
              className="block text-xs font-semibold uppercase tracking-wider text-[#07543E] mb-1.5"
            >
              Thank-You Message (Separate paragraphs with a blank line)
            </label>
            <textarea
              id="celebration-thankyou-message"
              rows={7}
              maxLength={2000}
              value={thankYouMessage}
              onChange={(e) => setThankYouMessage(e.target.value)}
              className="w-full px-3.5 py-3 text-sm leading-relaxed rounded-lg border border-[#07543E]/20 bg-white focus:outline-none focus:border-[#07543E]"
            />
          </div>
        </div>

        {/* Thank-You Hero Photograph (Uses existing Website Image Management system) */}
        <div className="pt-4 border-t border-[#07543E]/10">
          <div className="flex flex-col md:flex-row items-start gap-5 p-4 rounded-xl bg-[#FAF7F0] border border-[#C5A04A]/35">
            <div className="w-full md:w-52 aspect-[16/10] rounded-lg overflow-hidden bg-[#073B2B] border border-[#07543E]/15 shrink-0">
              <img
                src={thankYouImage.fileUrl}
                alt={thankYouImage.altText || 'Thank-You hero preview'}
                referrerPolicy="no-referrer"
                className={`w-full h-full ${getImageFitClass(thankYouImage.fitMode)} ${getHeroResponsiveObjectPositionClass(thankYouImage.focalPosition)}`}
              />
            </div>

            <div className="flex-1 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#737746] flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#C5A04A]" />
                <span>Thank-You Hero Photograph</span>
              </p>
              <h4 className="font-serif text-lg sm:text-xl font-semibold text-[#07543E]">
                {hasDedicatedThankYouPhoto
                  ? 'Custom Thank-You Hero Photograph Selected'
                  : 'Currently Using Your Main Welcome Hero Photograph'}
              </h4>
              <p className="text-xs sm:text-sm text-[#262820]/75 leading-relaxed">
                Select a wedding day or thank-you portrait from your Google Drive media library, upload a new photograph, or adjust focal position and overlay intensity inside <strong>Website Images</strong>.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenWebsiteImages}
                  className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-lg border border-[#07543E]/25 bg-white hover:bg-[#F2EBDD] text-[#07543E] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#C5A04A]" />
                  <span>Manage Thank-You Hero Photo in Website Images</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="pt-4 border-t border-[#07543E]/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <p className="text-xs text-[#262820]/70">
            Ceremony target remains <strong>Saturday, 12 December 2026 at 10:00 AM WAT</strong>.
          </p>
          <button
            type="submit"
            disabled={savingContent}
            className="inline-flex items-center justify-center gap-2 px-6 min-h-[46px] rounded-xl bg-[#07543E] hover:bg-[#073B2B] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] transition-colors shadow-sm cursor-pointer"
          >
            {savingContent ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-[#F3E5AB]" />
                <span>Save Celebration Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
