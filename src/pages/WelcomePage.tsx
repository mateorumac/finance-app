import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useAppData } from "../context/AppDataContext";
import { useTranslation } from "../context/I18nContext";
import { Button } from "../components/ui";
import "./WelcomePage.css";
import logoIcon from "../assets/logo.png";

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.11, delayChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.52, ease: [0.25, 0, 0.35, 1] as [number, number, number, number] } },
};

/* Right arrow — exact mirror of Header's BackArrowIcon, slightly longer line */
const ArrowIcon = () => (
  <svg
    className="welcome__cta-arrow"
    width="22"
    height="20"
    viewBox="0 0 26 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12H23" />
    <path d="M16 5l7 7-7 7" />
  </svg>
);

export function WelcomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading, profile } = useAuth();
  const { isLoading: dataLoading } = useAppData();
  const { t } = useTranslation();

  useEffect(() => {
    if (!authLoading && !dataLoading && isAuthenticated) {
      navigate(
        profile?.onboarding_done ? '/snapshot' : '/onboarding',
        { replace: true, state: { fromAppOpen: true } }
      );
    }
  }, [authLoading, dataLoading, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  if (authLoading || (isAuthenticated && dataLoading)) return null;

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate(profile?.onboarding_done ? '/snapshot' : '/onboarding');
    } else {
      navigate('/auth');
    }
  };

  return (
    <div className="welcome">
      <motion.div
        className="welcome__content page-content"
        variants={container}
        initial="hidden"
        animate="visible"
      >
        {/* Brand — top anchor at 3.75rem from screen top */}
        <motion.div className="welcome__brand" variants={item}>
          <img
            src={logoIcon}
            alt="Easeful"
            className="welcome__brand-icon"
            width={40}
            height={40}
            loading="eager"
            decoding="async"
          />
          <span className="welcome__brand-name">Easeful</span>
        </motion.div>

        {/*
          Main: flex:1 column.
          headline-block has flex:1 → fills all space above CTA, centers headline within it.
          CTA sits naturally at the bottom of main.
        */}
        <div className="welcome__main">
          <motion.div className="welcome__headline-block" variants={item}>
            <h2 className="welcome__headline">
              <span className="welcome__headline-muted">{t.welcome.headlineTop}</span>
              <span className="welcome__headline-white">{t.welcome.headlineMid}</span>
              <span className="welcome__headline-muted">{t.welcome.headlineBottom}</span>
            </h2>
            <p className="welcome__subtitle">{t.welcome.subtitle}</p>
          </motion.div>

          <motion.div className="welcome__cta-wrap" variants={item}>
            <Button size="lg" onClick={handleGetStarted}>
              {t.welcome.cta} <ArrowIcon />
            </Button>
          </motion.div>
        </div>

        {/*
          Tagline — outside main, so it's unaffected by main's flex centering.
          margin-top: 2rem  → gap between CTA and label (much larger than before).
          padding-bottom: 3.75rem → mirrors brand's 3.75rem distance from top,
          creating visual symmetry between top and bottom anchors.
        */}
        <motion.div className="welcome__tagline" variants={item}>
          <span className="welcome__tagline-line" />
          <span className="welcome__tagline-text">{t.welcome.privacy}</span>
          <span className="welcome__tagline-line" />
        </motion.div>
      </motion.div>
    </div>
  );
}
