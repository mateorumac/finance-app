import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useNavigation } from '../../context/NavigationContext';
import { useTranslation } from '../../context/I18nContext';
import type { Translations } from '../../i18n';
import './BottomNav.css';

const navItems: { to: string; labelKey: keyof Translations['nav']; icon: React.ReactNode }[] = [
  {
    to: '/snapshot',
    labelKey: 'snapshot',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
  },
  {
    to: '/scenarios',
    labelKey: 'scenarios',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 3h5v5" />
        <path d="M8 3H3v5" />
        <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />
        <path d="m15 9 6-6" />
      </svg>
    ),
  },
  {
    to: '/history',
    labelKey: 'history',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l4 2" />
      </svg>
    ),
  },
];

export function BottomNav() {
  const location = useLocation();
  const { setNonSwipeIntent } = useNavigation();
  const { t } = useTranslation();

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const isActive = location.pathname === item.to;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={setNonSwipeIntent}
            className={`bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`}
          >
            {isActive && (
              <motion.span
                className="bottom-nav__indicator"
                layoutId="bottom-nav-indicator"
                transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              />
            )}
            <motion.span
              className="bottom-nav__icon"
              animate={{ scale: isActive ? 1.05 : 1 }}
              transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            >
              {item.icon}
            </motion.span>
            <span className="bottom-nav__label">{t.nav[item.labelKey]}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
