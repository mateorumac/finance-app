import { useState, useEffect } from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { AnimatedOutlet } from './AnimatedOutlet';
import { WelcomeProModal } from '../ui/WelcomeProModal';
import { useAuth } from '../../context/AuthContext';
import { useSwipeTabs } from '../../hooks';
import './AppShell.css';

const log = import.meta.env.DEV
  ? (...args: unknown[]) => console.log('[AppShell]', ...args)
  : () => {};

const proWelcomeKey = (userId: string) => `easeful_pro_welcome_shown_${userId}`;

export function AppShell() {
  const { didUpgradeToPro, profile, clearProUpgrade } = useAuth();
  const [showWelcomePro, setShowWelcomePro] = useState(false);

  // When a free → pro upgrade is detected, show the welcome modal once per user.
  useEffect(() => {
    if (!didUpgradeToPro || !profile) return;
    const key = proWelcomeKey(profile.id);
    const alreadyShown = !!localStorage.getItem(key);
    log('upgrade detected: didUpgradeToPro=true, alreadyShown=', alreadyShown, 'key=', key);
    if (alreadyShown) {
      // Already welcomed — just clear the flag without showing again.
      clearProUpgrade();
    } else {
      setShowWelcomePro(true);
    }
  }, [didUpgradeToPro, profile, clearProUpgrade]);

  const handleWelcomeProClose = () => {
    if (profile) {
      localStorage.setItem(proWelcomeKey(profile.id), '1');
    }
    setShowWelcomePro(false);
    clearProUpgrade();
  };

  // Track whether a modal is open to disable swipe
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Check for modal presence
  useEffect(() => {
    const checkForModal = () => {
      const modal = document.querySelector('.confirm-modal__backdrop');
      setIsModalOpen(!!modal);
    };

    // Initial check
    checkForModal();

    // Set up MutationObserver to detect modal open/close
    const observer = new MutationObserver(checkForModal);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, []);

  // Set up swipe navigation
  const { swipeRef } = useSwipeTabs({ disabled: isModalOpen });

  return (
    <div className="app-shell">
      <Header />
      <main
        ref={swipeRef}
        className="app-shell__content"
      >
        <AnimatedOutlet />
      </main>
      <BottomNav />
      <WelcomeProModal isOpen={showWelcomePro} onClose={handleWelcomeProClose} />
    </div>
  );
}
