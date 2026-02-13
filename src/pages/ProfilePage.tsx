import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, Card, CardHeader, CardContent, ConfirmModal } from '../components/ui';
import './ProfilePage.css';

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

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatMemberSince(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  if (!user) return null;

  const displayName = user.name || user.email;
  const initials = getInitials(user.name || user.email);

  return (
    <div className="profile-page">
      <div className="page-content">
        <div className="profile-page__header">
          <button
            className="back-button back-button--icon"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeftIcon />
          </button>
          <div className="profile-page__header-text">
            <h1>Profile</h1>
            <p>Manage your account, subscription and support options.</p>
          </div>
        </div>

        {/* Section 1: User Info */}
        <Card className="profile-card">
          <CardContent>
            <div className="profile-user">
              <div className="profile-user__avatar">{initials}</div>
              <div className="profile-user__info">
                <span className="profile-user__name">{displayName}</span>
                {user.name && user.email && (
                  <span className="profile-user__email">{user.email}</span>
                )}
                <span className="profile-user__plan">Free Plan</span>
                {user.createdAt && (
                  <span className="profile-user__since">
                    Member since {formatMemberSince(user.createdAt)}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Subscription */}
        <Card className="profile-card">
          <CardHeader title="Subscription" />
          <CardContent>
            <div className="profile-subscription">
              <div className="profile-subscription__row">
                <span className="profile-subscription__label">Plan</span>
                <span className="profile-subscription__value">Free</span>
              </div>
              <div className="profile-subscription__row">
                <span className="profile-subscription__label">Status</span>
                <span className="profile-subscription__badge profile-subscription__badge--active">
                  Active
                </span>
              </div>
              <div className="profile-subscription__row">
                <span className="profile-subscription__label">Next billing</span>
                <span className="profile-subscription__value profile-subscription__value--muted">
                  No upcoming charges
                </span>
              </div>
            </div>
            <div className="profile-subscription__actions">
              <Button
                fullWidth
                onClick={() => showToast('Subscription management coming soon.')}
              >
                Manage Subscription
              </Button>
              <Button
                variant="ghost"
                fullWidth
                onClick={() => showToast('Subscription management coming soon.')}
              >
                View Plans
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Support */}
        <Card className="profile-card">
          <CardHeader title="Support" />
          <CardContent>
            <button
              className="profile-support__row"
              onClick={() => showToast('Support inbox coming soon.')}
            >
              <span className="profile-support__label">Contact support</span>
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
            <p className="profile-support__hint">
              We usually reply within 24-48h.
            </p>
          </CardContent>
        </Card>

        {/* Section 4: Log Out */}
        <div className="profile-page__logout">
          <Button
            variant="secondary"
            fullWidth
            onClick={() => setShowLogoutConfirm(true)}
            className="profile-logout-btn"
          >
            Log out
          </Button>
        </div>
      </div>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Log out?"
        message="You'll need to sign in again to access your data."
        confirmLabel="Log out"
        cancelLabel="Cancel"
        variant="destructive"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      {toast && (
        <div className="profile-toast">
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
