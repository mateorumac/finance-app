import { useState, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/I18nContext';
import { useNavigation } from '../../context/NavigationContext';
import { useAppData } from '../../context/AppDataContext';
import { ExportModal, UpgradeModal } from '../ui';
import { getCapabilities } from '../../utils/capabilities';
import { resolveScenarioLabel } from '../../utils/scenarios';
import logoIcon from '../../assets/logo.png';
import './Header.css';

function BackArrowIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function ExportIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { navigateNonSwipe, navigateBack } = useNavigation();

  // Detail pages: show back arrow + page title instead of logo.
  const isSnapshotPage = location.pathname === '/snapshot';
  const isResultsPage = location.pathname.startsWith('/results/');
  const isComparePage = location.pathname.startsWith('/compare');
  const isProfilePage = location.pathname === '/profile';
  const isSupportPage = location.pathname === '/support';
  const isPurchaseCheckPage = location.pathname === '/purchase-check';
  const isDetailPage = isResultsPage || isComparePage || isProfilePage || isSupportPage || isPurchaseCheckPage;
  const { user, logout, profile } = useAuth();
  const { t } = useTranslation();
  const { activeSnapshotId, getSnapshot, getScenario, getScenariosForSnapshot } = useAppData();
  const resultsScenarioId = isResultsPage
    ? location.pathname.match(/^\/results\/(.+)$/)?.[1]
    : undefined;
  const resultsScenario = resultsScenarioId ? getScenario(resultsScenarioId) : undefined;
  const detailPageTitle = isResultsPage
    ? (resultsScenario ? resolveScenarioLabel(resultsScenario, t) : undefined)
    : isComparePage ? t.compare.pageTitle
    : isProfilePage ? t.profile.title
    : isSupportPage ? t.support.title
    : isPurchaseCheckPage ? t.purchaseCheck.pageTitle
    : undefined;
  const handleBack = () => isResultsPage ? navigate('/scenarios') : navigateBack();
  const capabilities = getCapabilities(profile?.plan);
  const displayName = profile?.display_name?.trim() || '';
  const [menuOpen, setMenuOpen] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Route-aware export context
  const exportContext = useMemo(() => {
    const path = location.pathname;

    // /results/:scenarioId → single scenario
    const resultsMatch = path.match(/^\/results\/(.+)$/);
    if (resultsMatch) {
      const scenario = getScenario(resultsMatch[1]);
      if (scenario) {
        const snapshot = getSnapshot(scenario.snapshotId);
        if (snapshot) return { context: 'single' as const, snapshot, scenarios: [scenario] };
      }
    }

    // /compare → compare mode, all scenarios for active snapshot
    if (path.startsWith('/compare')) {
      if (activeSnapshotId) {
        const snapshot = getSnapshot(activeSnapshotId);
        const scenarios = getScenariosForSnapshot(activeSnapshotId);
        if (snapshot && scenarios.length > 0) {
          return { context: 'compare' as const, snapshot, scenarios };
        }
      }
    }

    // Fallback: use active snapshot's scenarios
    if (activeSnapshotId) {
      const snapshot = getSnapshot(activeSnapshotId);
      const scenarios = getScenariosForSnapshot(activeSnapshotId);
      if (snapshot && scenarios.length > 0) {
        return {
          context: scenarios.length >= 2 ? 'compare' as const : 'single' as const,
          snapshot,
          scenarios,
        };
      }
    }

    return null;
  }, [location.pathname, activeSnapshotId, getScenario, getSnapshot, getScenariosForSnapshot]);

  // Transparent → filled header on pages with hero backgrounds.
  // Results page:       scroll container is .results-page
  // Delta screen:       scroll container is .delta-page (same /snapshot route)
  // Snapshot view page: scroll container is .snapshot-page__content
  useEffect(() => {
    const needsScrollHeader = isDetailPage || isSnapshotPage;
    if (!needsScrollHeader) {
      setHeaderScrolled(false);
      return;
    }

    // Defer one frame so the new page has mounted before we query the DOM.
    // Without this, the query runs before the route's element is rendered and
    // returns null — scroll listener never attaches, header stays transparent.
    let cleanup: (() => void) | undefined;
    const raf = requestAnimationFrame(() => {
      // Try each candidate in priority order; .delta-page appears when the
      // snapshot delta screen is active (same /snapshot path, different state).
      const selector = isResultsPage
        ? '.results-page'
        : isPurchaseCheckPage
          ? '.purchase-check-page'
          : '.delta-page, .snapshot-page__content';
      const container = document.querySelector(selector) as HTMLElement | null;
      if (!container) return;

      setHeaderScrolled(container.scrollTop > 80);
      const onScroll = () => setHeaderScrolled(container.scrollTop > 80);
      container.addEventListener('scroll', onScroll, { passive: true });
      cleanup = () => container.removeEventListener('scroll', onScroll);
    });
    return () => {
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  // location.state lets the effect re-run when SnapshotPage switches to delta
  // mode without a path change (see SnapshotPage handleSave).
  }, [location.pathname, location.state]);

  // Close menu on click outside
  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  // Close menu on Escape
  useEffect(() => {
    if (!menuOpen) return;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [menuOpen]);

  const handleProfileClick = () => {
    setMenuOpen(false);
    navigateNonSwipe('/profile');
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
  };

  return (
    <>
      <header className={`header${headerScrolled ? ' header--scrolled' : ''}`}>
        <div className="header__content">
          <div className="header__brand">
            <AnimatePresence mode="wait" initial={false}>
              {isDetailPage ? (
                <motion.button
                  key="back"
                  className="header__back-btn"
                  onClick={handleBack}
                  aria-label="Go back"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
                >
                  <BackArrowIcon />
                </motion.button>
              ) : (
                <motion.div
                  key="brand"
                  className="header__brand-content"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
                >
                  <img src={logoIcon} alt="Easeful" className="header__logo-icon" />
                  <span className="header__logo-text">
                    {displayName ? `${t.header.greetingPrefix}, ${displayName}` : 'Easeful'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {isDetailPage && detailPageTitle && (
                <motion.span
                  key="detail-title"
                  className="header__scenario-name"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2, delay: 0.22, ease: [0.25, 0.1, 0.25, 1] } }}
                  exit={{ opacity: 0, x: -8, transition: { duration: 0.22, ease: [0.25, 0.1, 0.25, 1] } }}
                >
                  {detailPageTitle}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {user && (
            <div className="header__actions">
              <button
                className="header__export-btn"
                onClick={() => setShowExport(true)}
                disabled={!exportContext}
                aria-label={t.header.exportSummary}
              >
                <ExportIcon />
              </button>

              <div className="header__profile-wrapper" ref={menuRef}>
                <button
                  className={`header__profile-btn ${menuOpen ? 'header__profile-btn--active' : ''}`}
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-label={t.header.profileMenu}
                  aria-expanded={menuOpen}
                >
                  <ProfileIcon />
                </button>

                {menuOpen && (
                  <div className="header__menu">
                    <button
                      className="header__menu-item"
                      onClick={handleProfileClick}
                    >
                      {t.header.myProfile}
                    </button>
                    <button
                      className="header__menu-item header__menu-item--destructive"
                      onClick={handleLogout}
                    >
                      {t.header.logOut}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {exportContext && (
        <ExportModal
          isOpen={showExport}
          context={exportContext.context}
          snapshot={exportContext.snapshot}
          scenarios={exportContext.scenarios}
          onClose={() => setShowExport(false)}
          onUpgrade={!capabilities.canExportPDF ? () => { setShowExport(false); setShowUpgrade(true); } : undefined}
        />
      )}

      <UpgradeModal
        isOpen={showUpgrade}
        reason="pdf"
        onClose={() => setShowUpgrade(false)}
      />
    </>
  );
}
