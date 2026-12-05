import React, { useState, useEffect, useRef } from 'react';
import { Menu, Pause, Play, X } from 'lucide-react';
import { AppView, VisibilitySettingsData } from '../types';
import { DEFAULT_VISIBILITY_SETTINGS } from '../utils/visibilitySettings';

interface HeaderProps {
  coupleNames: string;
  activeView: AppView;
  puzzleEnabled?: boolean;
  giftingEnabled?: boolean;
  visibilitySettings?: VisibilitySettingsData;
  showMusicToggle?: boolean;
  isMusicPlaying?: boolean;
  hasMusicTrack?: boolean;
  onToggleMusic?: () => void;
  onNavigateSection: (sectionId: string) => void;
  onGoInvitation: () => void;
  onGoChallenge: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  coupleNames,
  activeView,
  puzzleEnabled = true,
  giftingEnabled = true,
  visibilitySettings = DEFAULT_VISIBILITY_SETTINGS,
  showMusicToggle = false,
  isMusicPlaying = false,
  hasMusicTrack = false,
  onToggleMusic,
  onNavigateSection,
  onGoInvitation,
  onGoChallenge
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [musicHovered, setMusicHovered] = useState(false);
  const [musicFocused, setMusicFocused] = useState(false);
  const [introAttentionActive, setIntroAttentionActive] = useState(false);
  const [tapFeedbackActive, setTapFeedbackActive] = useState(false);

  const hasPlayedIntroRef = useRef(false);
  const pointerInteractingRef = useRef(false);
  const tapFeedbackTimerRef = useRef<number | null>(null);

  const { sections, experience } = visibilitySettings;

  const leftNavItems = [
    ...(sections.welcome ? [{ id: 'welcome', label: 'Welcome' }] : []),
    ...(sections.ourStory ? [{ id: 'story', label: 'Our Story' }] : []),
    ...(sections.schedule ? [{ id: 'schedule', label: 'Schedule' }] : []),
    ...(puzzleEnabled && experience.photoPuzzle ? [{ id: 'puzzle', label: 'Puzzle' }] : [])
  ];

  const rightNavItems = [
    ...(giftingEnabled && sections.gifting ? [{ id: 'gifting', label: 'Gifting' }] : []),
    ...(sections.qa ? [{ id: 'faq', label: 'Q&A' }] : []),
    ...(sections.rsvp ? [{ id: 'rsvp', label: 'RSVP' }] : []),
    ...(sections.gallery ? [{ id: 'gallery', label: 'Gallery' }] : [])
  ];

  const navItems = [...leftNavItems, ...rightNavItems];
  const hasMobileMenuItems =
    navItems.length > 0 || experience.digitalInvitation || experience.challenge;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Brief one-time attention cue when the main website opens with music enabled
  useEffect(() => {
    if (!showMusicToggle || !hasMusicTrack || activeView !== 'website') {
      return;
    }
    if (hasPlayedIntroRef.current) {
      return;
    }
    hasPlayedIntroRef.current = true;

    let endTimer: number | undefined;
    const startTimer = window.setTimeout(() => {
      setIntroAttentionActive(true);
      endTimer = window.setTimeout(() => {
        setIntroAttentionActive(false);
      }, 3400);
    }, 550);

    return () => {
      window.clearTimeout(startTimer);
      if (endTimer !== undefined) {
        window.clearTimeout(endTimer);
      }
    };
  }, [showMusicToggle, hasMusicTrack, activeView]);

  useEffect(() => {
    return () => {
      if (tapFeedbackTimerRef.current !== null) {
        window.clearTimeout(tapFeedbackTimerRef.current);
      }
    };
  }, []);

  const handleSectionClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(sectionId);
  };

  const handleMusicButtonClick = () => {
    setIntroAttentionActive(false);
    setMusicFocused(false);
    onToggleMusic?.();

    if (hasMusicTrack) {
      if (tapFeedbackTimerRef.current !== null) {
        window.clearTimeout(tapFeedbackTimerRef.current);
      }
      setTapFeedbackActive(true);
      tapFeedbackTimerRef.current = window.setTimeout(() => {
        setTapFeedbackActive(false);
        tapFeedbackTimerRef.current = null;
      }, 1600);
    }
  };

  const musicTooltipText = !hasMusicTrack
    ? 'Wedding track not uploaded yet'
    : isMusicPlaying
    ? 'Music playing · Tap to pause'
    : 'Music paused · Tap to play';

  const showMusicTooltip =
    showMusicToggle &&
    (musicHovered ||
      musicFocused ||
      (hasMusicTrack && (introAttentionActive || tapFeedbackActive)));

  return (
    <header className="w-full border-b border-[#C5A04A]/25 bg-[#FAF7F0]/95 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-2.5 min-[380px]:px-4 sm:px-6 h-16 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-3">
        {/* Left Track: Single-line serif brand wordmark + Left Desktop Navigation */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <button
            type="button"
            onClick={() => handleSectionClick('top')}
            className="font-serif text-sm min-[380px]:text-base sm:text-xl lg:text-base xl:text-xl font-semibold tracking-[0.04em] min-[380px]:tracking-[0.08em] sm:tracking-[0.12em] lg:tracking-[0.08em] xl:tracking-[0.14em] text-[#07543E] uppercase hover:text-[#073B2B] transition-colors whitespace-nowrap truncate min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07543E] rounded-sm min-h-[44px] inline-flex items-center"
          >
            {coupleNames}
          </button>

          <nav
            aria-label="Primary Navigation Left"
            className="hidden lg:flex items-center gap-3 xl:gap-5 text-[11px] xl:text-[13px] font-medium tracking-[0.08em] xl:tracking-[0.14em] uppercase text-[#262820]/80 shrink-0"
          >
            {leftNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionClick(item.id)}
                className="hover:text-[#07543E] transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-8 cursor-pointer py-2"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Center Track: Centered, compact & discoverable background music Play/Pause control */}
        <div className="relative flex items-center justify-center shrink-0">
          {showMusicToggle ? (
            <>
              {/* Gentle breathing halo & subtle ripple while music is actively playing */}
              {hasMusicTrack && isMusicPlaying && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full border border-[#C5A04A]/55 bg-[#07543E]/10 animate-music-halo"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full border border-[#07543E]/30 animate-music-ripple"
                  />
                </>
              )}

              <button
                type="button"
                onPointerDown={() => {
                  pointerInteractingRef.current = true;
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') {
                    setMusicHovered(true);
                  }
                }}
                onPointerLeave={() => {
                  setMusicHovered(false);
                }}
                onFocus={() => {
                  if (!pointerInteractingRef.current) {
                    setMusicFocused(true);
                  }
                  pointerInteractingRef.current = false;
                }}
                onBlur={() => {
                  setMusicFocused(false);
                  pointerInteractingRef.current = false;
                }}
                onClick={handleMusicButtonClick}
                aria-label={musicTooltipText}
                aria-pressed={isMusicPlaying}
                title={musicTooltipText}
                data-music-playing={isMusicPlaying ? 'true' : 'false'}
                className={`relative z-10 inline-flex items-center justify-center w-11 h-11 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07543E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F0] ${
                  !hasMusicTrack
                    ? 'text-[#07543E]/40 border border-[#07543E]/15 hover:text-[#07543E]/65'
                    : isMusicPlaying
                    ? 'bg-[#07543E]/12 text-[#07543E] border border-[#C5A04A]/75 shadow-[0_2px_10px_-2px_rgba(7,84,62,0.22)] hover:bg-[#07543E]/18 active:scale-95'
                    : 'bg-[#FFFDF8] text-[#07543E] border border-[#C5A04A]/60 shadow-xs hover:bg-[#07543E]/8 hover:border-[#07543E]/35 active:scale-95'
                } ${hasMusicTrack && introAttentionActive ? 'animate-music-intro' : ''}`}
              >
                {hasMusicTrack && isMusicPlaying ? (
                  <span className="inline-flex items-center justify-center gap-1" aria-hidden="true">
                    <Pause className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                    <span className="inline-flex items-end gap-[2px] h-3.5">
                      <span className="w-[2px] h-3 rounded-full bg-[#C5A04A] animate-music-eq-1" />
                      <span className="w-[2px] h-3.5 rounded-full bg-[#07543E] animate-music-eq-2" />
                      <span className="w-[2px] h-2.5 rounded-full bg-[#C5A04A] animate-music-eq-3" />
                    </span>
                  </span>
                ) : isMusicPlaying ? (
                  <Pause className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" strokeWidth={2.1} aria-hidden="true" />
                )}
              </button>

              {/* Contextual floating label/tooltip below sticky top control */}
              <div
                role="status"
                aria-hidden={!showMusicTooltip}
                className={`pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 z-40 whitespace-nowrap rounded-lg bg-[#073B2B] text-[#FAF7F0] border border-[#C5A04A]/50 px-2.5 py-1 text-[11px] font-medium tracking-wide shadow-lg transition-opacity duration-200 ${
                  showMusicTooltip ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#073B2B] border-l border-t border-[#C5A04A]/50"
                />
                <span>{musicTooltipText}</span>
              </div>
            </>
          ) : (
            <span aria-hidden="true" className="w-0 h-11" />
          )}
        </div>

        {/* Right Track: Right Desktop Navigation + Puzzle CTA + Mobile Drawer Button */}
        <div className="flex items-center justify-end lg:justify-between gap-1 sm:gap-2 min-w-0">
          <nav
            aria-label="Primary Navigation Right"
            className="hidden lg:flex items-center gap-3 xl:gap-5 text-[11px] xl:text-[13px] font-medium tracking-[0.08em] xl:tracking-[0.14em] uppercase text-[#262820]/80 shrink-0"
          >
            {rightNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionClick(item.id)}
                className="hover:text-[#07543E] transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-8 cursor-pointer py-2"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto lg:ml-0">
            {puzzleEnabled && experience.photoPuzzle && (
              <button
                type="button"
                onClick={() => handleSectionClick('puzzle')}
                className="inline-flex items-center justify-center px-2.5 min-[460px]:px-3 sm:px-4 min-h-[44px] text-[11px] sm:text-xs font-semibold tracking-[0.06em] min-[460px]:tracking-[0.1em] sm:tracking-[0.14em] uppercase text-white bg-[#07543E] hover:bg-[#073B2B] transition-colors rounded-lg whitespace-nowrap shrink-0 border border-[#C5A04A]/45 cursor-pointer"
              >
                <span className="min-[460px]:hidden">Puzzle</span>
                <span className="hidden min-[460px]:inline">Solve a puzzle</span>
              </button>
            )}

            {hasMobileMenuItems && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#07543E] hover:bg-[#07543E]/8 transition-colors cursor-pointer shrink-0"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Mobile Navigation Menu */}
      {mobileMenuOpen && hasMobileMenuItems && (
        <div className="lg:hidden border-t border-[#C5A04A]/20 bg-[#FAF7F0] px-4 py-3 shadow-md">
          <nav
            aria-label="Mobile Navigation"
            className="grid grid-cols-2 gap-2 text-sm font-medium uppercase tracking-wider text-[#262820]"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionClick(item.id)}
                className="text-left px-3 min-h-[44px] flex items-center rounded-md hover:bg-[#07543E]/8 text-[#07543E] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            {experience.digitalInvitation && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoInvitation();
                }}
                className="text-left px-3 min-h-[44px] flex items-center rounded-md hover:bg-[#07543E]/8 text-[#07543E] cursor-pointer"
              >
                Digital Invite
              </button>
            )}
            {experience.challenge && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoChallenge();
                }}
                className={`col-span-2 text-left px-3 min-h-[46px] flex items-center rounded-md font-semibold cursor-pointer ${
                  activeView === 'welcome' || activeView === 'quiz'
                    ? 'bg-[#07543E] text-white'
                    : 'bg-[#F2EBDD] text-[#07543E]'
                }`}
              >
                Wedding Guest Challenge
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
