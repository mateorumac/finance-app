import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/I18nContext';
import { useNavigation } from '../context/NavigationContext';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useAppUpdate, activateAndReload } from '../components/ui/AppUpdateBanner';
import { supabase } from '../lib/supabase';
import { formatPlan } from '../utils/capabilities';
import { trackEvent } from '../utils/analytics';
import { openCheckout, openManage } from '../utils/billing';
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

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="dmodal__warning-icon" aria-hidden="true">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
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
  const { user, profile, logout, updateProfile } = useAuth();
  const { t, lang } = useTranslation();
  const { navigateWithSwipe } = useNavigation();
  const { isInstallable, isInstalled, install } = useInstallPrompt();
  const { updateAvailable } = useAppUpdate();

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

  // Delete account modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Settings modal
  const [showSettings, setShowSettings] = useState(false);
  const [settingsLang, setSettingsLang] = useState('en');
  const [settingsCurrency, setSettingsCurrency] = useState('EUR');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Subscription billing info
  type SubInfo =
    | { status: 'loading' }
    | { status: 'none' }
    | { status: 'payment_issue' }
    | { status: 'renews'; date: Date }
    | { status: 'expires'; date: Date };

  const [subInfo, setSubInfo] = useState<SubInfo>({ status: 'loading' });

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    supabase
      .from('subscriptions')
      .select('status, current_period_end, cancel_at_period_end')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) { setSubInfo({ status: 'none' }); return; }

        const { status, current_period_end, cancel_at_period_end } = data;

        if (status === 'past_due') { setSubInfo({ status: 'payment_issue' }); return; }
        if (status !== 'active' && status !== 'trialing') { setSubInfo({ status: 'none' }); return; }

        const epochMs = typeof current_period_end === 'number' ? current_period_end * 1000 : NaN;
        const date = new Date(epochMs);
        if (isNaN(date.getTime())) { setSubInfo({ status: 'none' }); return; }

        setSubInfo(cancel_at_period_end
          ? { status: 'expires', date }
          : { status: 'renews', date });
      });

    return () => { cancelled = true; };
  }, [user]);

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

  // ESC closes whichever modal is open (blocked while a deletion is in progress)
  useEffect(() => {
    if (!showSettings && !showEditName && !showDeleteModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDeleting) return;
        setShowSettings(false);
        setShowEditName(false);
        setShowDeleteModal(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showSettings, showEditName, showDeleteModal, isDeleting]);

  // Prevent body scroll while a modal is open
  useEffect(() => {
    if (!showSettings && !showEditName && !showDeleteModal) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [showSettings, showEditName, showDeleteModal]);

  // Reset delete input when modal closes
  useEffect(() => {
    if (!showDeleteModal) setDeleteInput('');
  }, [showDeleteModal]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  // Real account deletion
  // Requires a SECURITY DEFINER RPC in Supabase:
  //   CREATE OR REPLACE FUNCTION public.delete_user()
  //   RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
  //   BEGIN DELETE FROM auth.users WHERE id = auth.uid(); END; $$;
  const handleDeleteAccount = async () => {
    if (isDeleting || deleteInput !== 'DELETE') return;
    setIsDeleting(true);

    try {
      console.log('[DeleteAccount] Deleting scenarios…');
      const { error: scenariosErr } = await supabase
        .from('scenarios')
        .delete()
        .eq('user_id', user!.id);
      if (scenariosErr) throw scenariosErr;

      console.log('[DeleteAccount] Deleting snapshots…');
      const { error: snapshotsErr } = await supabase
        .from('snapshots')
        .delete()
        .eq('user_id', user!.id);
      if (snapshotsErr) throw snapshotsErr;

      console.log('[DeleteAccount] Deleting profile row…');
      const { error: profileErr } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user!.id);
      if (profileErr) throw profileErr;

      // Delete auth user via DB function with SECURITY DEFINER
      console.log('[DeleteAccount] Deleting auth user…');
      const { error: rpcErr } = await supabase.rpc('delete_user');
      if (rpcErr) throw rpcErr;

      // Clear all easeful_ localStorage keys
      console.log('[DeleteAccount] Clearing local caches…');
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('easeful_')) keysToRemove.push(key);
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));

      console.log('[DeleteAccount] Done — signing out and redirecting.');
      // Auth user is already deleted — signOut will 403 because the JWT is
      // invalidated. Fire-and-forget; the redirect clears the session client-side.
      trackEvent('account_deleted');
      supabase.auth.signOut().catch(() => {});
      window.location.href = '/';
    } catch (err) {
      console.error('[DeleteAccount] Error:', err);
      setIsDeleting(false);
      showToast(t.profile.deleteAccountError);
    }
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
      trackEvent(field === 'language' ? 'language_changed' : 'currency_changed', { value });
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
      trackEvent('display_name_updated');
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

        {/* ── Toolbar ── */}
        <div className="profile-page__toolbar">
          <p className="profile-page__description">{t.profile.description}</p>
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
                  {subInfo.status === 'loading' && '—'}
                  {subInfo.status === 'none' && t.profile.noActiveSubscription}
                  {subInfo.status === 'payment_issue' && t.profile.paymentIssue}
                  {(subInfo.status === 'renews' || subInfo.status === 'expires') && (
                    <>
                      {subInfo.status === 'renews' ? t.profile.renewsOn : t.profile.expiresOn}{' '}
                      {subInfo.date.toLocaleDateString(lang, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </>
                  )}
                </span>
              </div>
            </div>
            <div className="profile-subscription__actions">
              <Button
                fullWidth
                onClick={profile.plan === 'free'
                  ? () => { trackEvent('upgrade_plan_clicked', { source: 'profile' }); openCheckout(lang); }
                  : () => { trackEvent('manage_subscription_clicked'); openManage(lang); }
                }
              >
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
              onClick={() => { trackEvent('contact_support_clicked'); navigateWithSwipe('/support', 1); }}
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

        {/* ── App ── */}
        {(isInstallable && !isInstalled || updateAvailable) && (
          <Card className="profile-card">
            <CardHeader title={t.profile.appTitle} />
            <CardContent>
              {isInstallable && !isInstalled && (
                <>
                  <button
                    className="profile-support__row"
                    onClick={() => { trackEvent('pwa_install_clicked'); install(); }}
                  >
                    <span className="profile-support__label">{t.profile.appInstall}</span>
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
                  <p className="profile-support__hint">{t.profile.appInstallDesc}</p>
                </>
              )}
              {updateAvailable && (
                <>
                  <button
                    className="profile-support__row"
                    onClick={activateAndReload}
                  >
                    <span className="profile-support__label">{t.profile.appUpdate}</span>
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
                  <p className="profile-support__hint">{t.profile.appUpdateDesc}</p>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Account ── */}
        <Card className="profile-card">
          <CardHeader title={t.profile.accountTitle} />
          <CardContent>
            <span className="profile-account__delete-label">{t.profile.deleteAccount}</span>
            <p className="profile-account__delete-hint">{t.profile.deleteAccountHint}</p>
            <button
              className="profile-account__delete-btn"
              onClick={() => setShowDeleteModal(true)}
            >
              {t.profile.deleteAccount}
            </button>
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

      {/* ── Delete Account modal ── */}
      {createPortal(
        <AnimatePresence>
          {showDeleteModal && (
            <motion.div
              key="delete-backdrop"
              className="pmodal__backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => { if (!isDeleting) setShowDeleteModal(false); }}
            >
              <motion.div
                className="pmodal dmodal"
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="dmodal-title"
              >
                <div className="pmodal__head">
                  <div className="dmodal__title-row">
                    <WarningIcon />
                    <span className="pmodal__title" id="dmodal-title">{t.profile.deleteModalTitle}</span>
                  </div>
                  <button
                    className="pmodal__close"
                    onClick={() => { if (!isDeleting) setShowDeleteModal(false); }}
                    aria-label={t.profile.cancel}
                    disabled={isDeleting}
                  >
                    <CloseIcon />
                  </button>
                </div>

                <p className="dmodal__body">{t.profile.deleteModalBody}</p>

                <div className="pmodal__section">
                  <span className="dmodal__input-label">{t.profile.deleteModalInputPlaceholder}</span>
                  <Input
                    className="dmodal__input"
                    type="text"
                    value={deleteInput}
                    onChange={(e) => setDeleteInput(e.target.value)}
                    placeholder="DELETE"
                    autoComplete="off"
                    autoFocus
                    disabled={isDeleting}
                  />
                </div>

                <div className="pmodal__actions">
                  <button
                    className="dmodal__cancel-btn"
                    onClick={() => { if (!isDeleting) setShowDeleteModal(false); }}
                    disabled={isDeleting}
                  >
                    {t.profile.deleteModalCancel}
                  </button>
                  <button
                    className="dmodal__confirm-btn"
                    disabled={deleteInput !== 'DELETE' || isDeleting}
                    onClick={handleDeleteAccount}
                  >
                    {isDeleting ? t.profile.deleteAccountDeleting : t.profile.deleteModalConfirm}
                  </button>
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
