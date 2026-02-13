import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/logo-icon-text-transparent.png';
import './Header.css';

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

export function Header() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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
    navigate('/profile');
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
  };

  return (
    <header className="header">
      <div className="header__content">
        <div className="header__brand">
          <img src={logo} alt="Easeful" className="header__logo-image" />
        </div>

        {user && (
          <div className="header__profile-wrapper" ref={menuRef}>
            <button
              className={`header__profile-btn ${menuOpen ? 'header__profile-btn--active' : ''}`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Profile menu"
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
                  My Profile
                </button>
                <button
                  className="header__menu-item header__menu-item--destructive"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
