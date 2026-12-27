import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useSettings } from '../context/SettingsContext';
import { useTranslation } from '../context/I18nContext';
import { useStore } from '../context/useStore';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useAppUpdate, activateAndReload } from '../components/ui/AppUpdateBanner';
import { Button, Card, CardHeader, CardContent, ConfirmModal, Select, Input } from '../components/ui';
import type { SelectOption } from '../components/ui';
import {
  CURRENCIES, deleteAllData, exportData, readBackupFile, replaceData,
  type BackupResult, type Settings,
} from '../services';
import type { SupportedLocale } from '../i18n';
import pencilIcon from '../assets/icons/pencil.png';
import './ProfilePage.css';

const LANGUAGE_OPTIONS: SelectOption[] = [
  { value: 'en', label: 'English' },
  { value: 'hr', label: 'Hrvatski' },
];

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function ActionRow({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  return (
    <>
      <button className="profile-action__row" onClick={onClick}>
        <span>{label}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
      <p className="profile-action__hint">{hint}</p>
    </>
  );
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function ProfilePage() {
  const { settings, updateSettings } = useSettings();
  const { t, lang } = useTranslation();
  const { data } = useStore();
  const { isInstallable, isInstalled, install } = useInstallPrompt();
  const { updateAvailable } = useAppUpdate();

  const [toast, setToast] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingImport, setPendingImport] = useState<Extract<BackupResult, { ok: true }> | null>(null);
  const [showEditName, setShowEditName] = useState(false);
  const [editName, setEditName] = useState('');
  const [editNameError, setEditNameError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ESC closes the name dialog, and the page behind it doesn't scroll
  useEffect(() => {
    if (!showEditName) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowEditName(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [showEditName]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  // If saving fails, StorageNotice says why, so callers only handle success.
  const save = (patch: Partial<Settings>, message: string) =>
    updateSettings(patch).then(() => { showToast(message); return true; }, () => false);

  const openEditName = () => {
    setEditName(settings.displayName ?? '');
    setEditNameError('');
    setShowEditName(true);
  };

  const handleSaveName = async () => {
    const name = editName.trim();
    if (name.length > 40) {
      setEditNameError(t.profile.nameTooLong);
      return;
    }
    if (await save({ displayName: name || null }, t.profile.nameUpdatedToast)) setShowEditName(false);
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be chosen again
    if (!file) return;
    const result = await readBackupFile(file);
    if (result.ok) setPendingImport(result);
    else showToast(result.reason === 'newer' ? t.profile.importNewer : t.profile.importInvalid);
  };

  const handleImport = async () => {
    if (!pendingImport) return;
    setPendingImport(null);
    await replaceData(pendingImport.data).then(() => showToast(t.profile.importedToast), () => {});
  };

  const importMessage = pendingImport
    ? t.profile.importConfirmMessage
        .replace('{date}', pendingImport.exportedAt.toLocaleDateString(lang))
        .replace('{fileSnapshots}', String(pendingImport.data.snapshots.length))
        .replace('{fileScenarios}', String(pendingImport.data.scenarios.length))
        .replace('{snapshots}', String(data.snapshots.length))
        .replace('{scenarios}', String(data.scenarios.length))
    : '';

  return (
    <div className="profile-page">
      <div className="page-content">
        <p className="profile-page__description">{t.profile.description}</p>

        {/* ── Name ── */}
        <Card className="profile-card">
          <CardContent>
            <div className="profile-user">
              <div className="profile-user__avatar">
                {settings.displayName ? getInitials(settings.displayName) : <PersonIcon />}
              </div>
              <div className="profile-user__info">
                <div className="profile-user__name-row">
                  <span className="profile-user__name">{settings.displayName ?? t.profile.noName}</span>
                  <button
                    className="profile-user__edit-btn"
                    onClick={openEditName}
                    aria-label={t.profile.editDisplayName}
                  >
                    <img src={pencilIcon} alt="" className="icon--tint" width={14} height={14} />
                  </button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Language and currency ── */}
        <Card className="profile-card profile-card--preferences">
          <CardHeader title={t.profile.preferencesTitle} />
          <CardContent>
            <div className="pmodal__section">
              <span className="pmodal__section-label">{t.profile.languageLabel}</span>
              <Select
                options={LANGUAGE_OPTIONS}
                value={settings.language}
                onChange={(val) => { void save({ language: val as SupportedLocale }, t.profile.savedToast); }}
              />
            </div>
            <div className="pmodal__section">
              <span className="pmodal__section-label">{t.profile.currencyLabel}</span>
              <Select
                options={CURRENCIES.map((code) => ({ value: code, label: t.currencies[code] }))}
                value={settings.currency}
                onChange={(val) => { void save({ currency: val }, t.profile.savedToast); }}
              />
            </div>
          </CardContent>
        </Card>

        {/* ── Data ── */}
        <Card className="profile-card">
          <CardHeader title={t.profile.dataTitle} />
          <CardContent>
            <p className="profile-data__info">{t.profile.dataInfo}</p>
            <p className="profile-data__info">{t.profile.dataAdvice}</p>
            <ActionRow label={t.profile.exportData} hint={t.profile.exportDataHint} onClick={() => exportData(data)} />
            <ActionRow label={t.profile.importData} hint={t.profile.importDataHint} onClick={() => fileInputRef.current?.click()} />
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChosen}
              hidden
            />
            <button className="profile-data__delete-btn" onClick={() => setShowDeleteConfirm(true)}>
              {t.profile.deleteAll}
            </button>
          </CardContent>
        </Card>

        {/* ── App ── */}
        {((isInstallable && !isInstalled) || updateAvailable) && (
          <Card className="profile-card">
            <CardHeader title={t.profile.appTitle} />
            <CardContent>
              {isInstallable && !isInstalled && (
                <ActionRow label={t.profile.appInstall} hint={t.profile.appInstallDesc} onClick={() => install()} />
              )}
              {updateAvailable && (
                <ActionRow label={t.profile.appUpdate} hint={t.profile.appUpdateDesc} onClick={activateAndReload} />
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <ConfirmModal
        isOpen={pendingImport !== null}
        title={t.profile.importConfirmTitle}
        message={importMessage}
        confirmLabel={t.profile.importConfirm}
        cancelLabel={t.profile.cancel}
        variant="destructive"
        onConfirm={handleImport}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmModal
        isOpen={showDeleteConfirm}
        title={t.profile.deleteAllTitle}
        message={t.profile.deleteAllMessage}
        confirmLabel={t.profile.deleteAll}
        cancelLabel={t.profile.cancel}
        variant="destructive"
        onConfirm={() => { void deleteAllData(); }}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {toast && (
        <div className="profile-toast" role="status">
          <span>{toast}</span>
        </div>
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
                  <button className="pmodal__close" onClick={() => setShowEditName(false)} aria-label={t.profile.close}>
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
                    autoFocus
                  />
                  {editNameError && <p className="pmodal__error">{editNameError}</p>}
                </div>

                <div className="pmodal__actions">
                  <Button variant="ghost" onClick={() => setShowEditName(false)}>{t.profile.cancel}</Button>
                  <Button onClick={handleSaveName}>{t.profile.saveBtn}</Button>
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
