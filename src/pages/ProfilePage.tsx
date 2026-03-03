import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/I18nContext';
import { useNavigation } from '../context/NavigationContext';
import { supabase } from '../lib/supabase';
import { formatPlan } from '../utils/capabilities';
import { Button, Card, CardHeader, CardContent, ConfirmModal, Select, Input } from '../components/ui';
import type { SelectOption } from '../components/ui';
import settingsIcon from '../assets/icons/settings.png';
import pencilIcon from '../assets/icons/pencil.png';
import './ProfilePage.css';

// ─── Data ────────────────────────────────────────────────────────────────────

const LANGUAGE_OPTIONS: SelectOption[] = [
  { value: 'en', label: 'English' },
  { value: 'hr', label: 'Hrvatski' },
];


// ─── Icons ────────────────────────────────────────────────────────────────────

function ArrowLeftIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatMemberSince(dateStr: string, lang: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString(lang, { month: 'short', year: 'numeric' });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, logout, updateProfile } = useAuth();
  const { t, lang } = useTranslation();
  const { navigateWithSwipe } = useNavigation();

  const CURRENCY_OPTIONS: SelectOption[] = [
    { value: 'EUR', label: t.currencies.EUR },
    { value: 'USD', label: t.currencies.USD },
    { value: 'GBP', label: t.currencies.GBP },
    { value: 'CHF', label: t.currencies.CHF },
    { value: 'JPY', label: t.currencies.JPY },
    { value: 'CAD', label: t.currencies.CAD },
    { value: 'AUD', label: t.currencies.AUD },
    { value: 'SEK', label: t.currencies.SEK },
    { value: 'NOK', label: t.currencies.NOK },
    { value: 'DKK', label: t.currencies.DKK },
    { value: 'PLN', label: t.currencies.PLN },
    { value: 'CZK', label: t.currencies.CZK },
    { value: 'HUF', label: t.currencies.HUF },
    { value: 'RON', label: t.currencies.RON },
  ];

  // Toast
  const [toast, setToast] = useState<string | null>(null);

  // Logout confirm
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Settings modal
  const [showSettings, setShowSettings] = useState(false);
  const [settingsLang, setSettingsLang] = useState('en');
  const [settingsCurrency, setSettingsCurrency] = useState('EUR');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Edit Name modal
  const [showEditName, setShowEditName] = useState(false);
  const [editName, setEditName] = useState('');
  const [editNameError, setEditNameError] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);

  // Populate settings values from profile whenever the modal opens
  useEffect(() => {
    if (showSettings && profile) {
      setSettingsLang(profile.language ?? 'en');
      setSettingsCurrency(profile.currency ?? 'EUR');
    }
  }, [showSettings, profile]);

  // Populate edit-name value whenever the modal opens
  useEffect(() => {
    if (showEditName && profile) {
      setEditName(profile.display_name ?? '');
      setEditNameError('');
    }
  }, [showEditName, profile]);

  // ESC closes whichever modal is open
  useEffect(() => {
    if (!showSettings && !showEditName) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSettings(false);
        setShowEditName(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showSettings, showEditName]);

  // Prevent body scroll while a modal is open
  useEffect(() => {
    if (!showSettings && !showEditName) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [showSettings, showEditName]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  // Auto-save a single settings field
  const handleSaveSetting = async (field: 'language' | 'currency', value: string) => {
    if (!profile) return;
    setIsSavingSettings(true);
    const { error } = await supabase
      .from('profiles')
      .update({ [field]: value })
      .eq('id', profile.id);
    setIsSavingSettings(false);
    if (!error) {
      updateProfile({ ...profile, [field]: value });
      showToast(t.profile.savedToast);
    } else {
      // Revert the local select back to the profile value
      if (field === 'language') setSettingsLang(profile.language ?? 'en');
      else setSettingsCurrency(profile.currency ?? 'EUR');
      showToast(t.profile.saveFailedToast);
    }
  };

  // Save display name
  const handleSaveName = async () => {
    if (!profile) return;
    const trimmed = editName.trim();
    if (trimmed.length > 40) {
      setEditNameError(t.profile.nameTooLong);
      return;
    }
    setIsSavingName(true);
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: trimmed || null })
      .eq('id', profile.id);
    setIsSavingName(false);
    if (!error) {
      updateProfile({ ...profile, display_name: trimmed || null });
      setShowEditName(false);
      showToast(t.profile.nameUpdatedToast);
    } else {
      setEditNameError(t.profile.saveFailedToast);
    }
  };

  if (!user || !profile) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  const displayName = profile.display_name || user.email;
  const initials = getInitials(profile.display_name || user.email);
  const planLabel = profile.plan === 'free' ? t.profile.freePlan : formatPlan(profile.plan);

  return (
    <div className="profile-page">
      <div className="page-content">

        {/* ── Header ── */}
        <div className="profile-page__header">
          <button
            className="back-button back-button--icon"
            onClick={() => navigate(-1)}
            aria-label={t.profile.goBack}
          >
            <ArrowLeftIcon />
          </button>
          <div className="profile-page__header-text">
            <h1>{t.profile.title}</h1>
            <p>{t.profile.description}</p>
          </div>
          <button
            className="profile-header-settings-btn"
            onClick={() => setShowSettings(true)}
            aria-label={t.profile.settingsAriaLabel}
          >
            <img src={settingsIcon} alt="" className="icon--tint" width={20} height={20} />
          </button>
        </div>

        {/* ── User info ── */}
        <Card className="profile-card">
          <CardContent>
            <div className="profile-user">
              <div className="profile-user__avatar">{initials}</div>
              <div className="profile-user__info">
                <div className="profile-user__name-row">
                  <span className="profile-user__name">{displayName}</span>
                  <button
                    className="profile-user__edit-btn"
                    onClick={() => setShowEditName(true)}
                    aria-label={t.profile.editDisplayName}
                  >
                    <img src={pencilIcon} alt="" className="icon--tint" width={14} height={14} />
                  </button>
                </div>
                {profile.display_name && (
                  <span className="profile-user__email">{user.email}</span>
                )}
                <span className="profile-user__plan-badge">{planLabel}</span>
                {profile.created_at && (
                  <span className="profile-user__since">
                    {t.profile.memberSince} {formatMemberSince(profile.created_at, lang)}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Subscription ── */}
        <Card className="profile-card">
          <CardHeader title={t.profile.subscriptionTitle} />
          <CardContent>
            <div className="profile-subscription">
              <div className="profile-subscription__top">
                <span className="profile-subscription__plan-name">
                  {profile.plan === 'free' ? t.profile.planFree : formatPlan(profile.plan)}
                </span>
                <span className={`profile-subscription__badge ${profile.plan === 'free' ? 'profile-subscription__badge--neutral' : 'profile-subscription__badge--active'}`}>
                  {profile.plan === 'free' ? t.profile.planFree : t.profile.planActive}
                </span>
              </div>
              <div className="profile-subscription__detail">
                <span className="profile-subscription__label">{t.profile.nextBilling}</span>
                <span className="profile-subscription__value profile-subscription__value--muted">
                  {t.profile.noUpcomingCharges}
                </span>
              </div>
            </div>
            <div className="profile-subscription__actions">
              <Button fullWidth onClick={() => showToast(t.profile.subscriptionComingSoon)}>
                {profile.plan === 'free' ? t.profile.upgradePlan : t.profile.manageSubscription}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── Support ── */}
        <Card className="profile-card">
          <CardHeader title={t.profile.supportTitle} />
          <CardContent>
            <button
              className="profile-support__row"
              onClick={() => navigateWithSwipe('/support', 1)}
            >
              <span className="profile-support__label">{t.profile.contactSupport}</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
            <p className="profile-support__hint">{t.profile.supportHint}</p>
          </CardContent>
        </Card>

        {/* ── Log out ── */}
        <div className="profile-page__logout">
          <Button
            variant="ghost"
            fullWidth
            onClick={() => setShowLogoutConfirm(true)}
            className="profile-logout-btn"
          >
            {t.profile.logOut}
          </Button>
        </div>
      </div>

      {/* Logout confirm */}
      <ConfirmModal
        isOpen={showLogoutConfirm}
        title={t.profile.logOutTitle}
        message={t.profile.logOutMessage}
        confirmLabel={t.profile.logOutConfirm}
        cancelLabel={t.profile.cancel}
        variant="destructive"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      {/* Toast */}
      {toast && (
        <div className="profile-toast">
          <span>{toast}</span>
        </div>
      )}

      {/* ── Settings modal ── */}
      {createPortal(
        <AnimatePresence>
          {showSettings && (
            <motion.div
              key="settings-backdrop"
              className="pmodal__backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setShowSettings(false)}
            >
              <motion.div
                className="pmodal"
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="pmodal-settings-title"
              >
                <div className="pmodal__head">
                  <span className="pmodal__title" id="pmodal-settings-title">{t.profile.settingsTitle}</span>
                  <button
                    className="pmodal__close"
                    onClick={() => setShowSettings(false)}
                    aria-label={t.profile.close}
                  >
                    <CloseIcon />
                  </button>
                </div>

                <div className="pmodal__section">
                  <span className="pmodal__section-label">{t.profile.languageLabel}</span>
                  <Select
                    options={LANGUAGE_OPTIONS}
                    value={settingsLang}
                    onChange={(val) => {
                      setSettingsLang(val);
                      handleSaveSetting('language', val);
                    }}
                    disabled={isSavingSettings}
                  />
                </div>

                <div className="pmodal__section">
                  <span className="pmodal__section-label">{t.profile.currencyLabel}</span>
                  <Select
                    options={CURRENCY_OPTIONS}
                    value={settingsCurrency}
                    onChange={(val) => {
                      setSettingsCurrency(val);
                      handleSaveSetting('currency', val);
                    }}
                    disabled={isSavingSettings}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Edit Name modal ── */}
      {createPortal(
        <AnimatePresence>
          {showEditName && (
            <motion.div
              key="editname-backdrop"
              className="pmodal__backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setShowEditName(false)}
            >
              <motion.div
                className="pmodal"
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="pmodal-name-title"
              >
                <div className="pmodal__head">
                  <span className="pmodal__title" id="pmodal-name-title">{t.profile.editNameTitle}</span>
                  <button
                    className="pmodal__close"
                    onClick={() => setShowEditName(false)}
                    aria-label={t.profile.close}
                  >
                    <CloseIcon />
                  </button>
                </div>

                <div className="pmodal__section">
                  <Input
                    type="text"
                    value={editName}
                    onChange={(e) => {
                      setEditName(e.target.value);
                      setEditNameError('');
                    }}
                    placeholder={t.profile.namePlaceholder}
                    disabled={isSavingName}
                    autoFocus
                  />
                  {editNameError && <p className="pmodal__error">{editNameError}</p>}
                </div>

                <div className="pmodal__actions">
                  <Button
                    variant="ghost"
                    onClick={() => setShowEditName(false)}
                    disabled={isSavingName}
                  >
                    {t.profile.cancel}
                  </Button>
                  <Button onClick={handleSaveName} disabled={isSavingName}>
                    {isSavingName ? t.profile.savingBtn : t.profile.saveBtn}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
