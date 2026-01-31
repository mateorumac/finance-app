import { useState, useEffect } from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { AnimatedOutlet } from './AnimatedOutlet';
import { useSwipeTabs } from '../../hooks';
import './AppShell.css';

export function AppShell() {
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
    </div>
  );
}
