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
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.25, 0, 0.35, 1] as [number, number, number, number] } },
};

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
        <motion.div className="welcome__hero" variants={item}>
          <div className="welcome__brand">
            <img
              src={logoIcon}
              alt="Easeful"
              className="welcome__brand-icon"
              width={40}
              height={40}
              loading="eager"
              decoding="async"
            />
            <h1 className="welcome__title">Easeful</h1>
          </div>

          <p className="welcome__subtitle">{t.welcome.subtitle}</p>
        </motion.div>

        <motion.div className="welcome__features" variants={item}>
          <div className="welcome__feature">
            <span className="welcome__feature-icon">?</span>
            <div>
              <h3>{t.welcome.jobTitle}</h3>
              <p>{t.welcome.jobDesc}</p>
            </div>
          </div>

          <div className="welcome__feature">
            <span className="welcome__feature-icon">?</span>
            <div>
              <h3>{t.welcome.citiesTitle}</h3>
              <p>{t.welcome.citiesDesc}</p>
            </div>
          </div>

          <div className="welcome__feature">
            <span className="welcome__feature-icon">?</span>
            <div>
              <h3>{t.welcome.businessTitle}</h3>
              <p>{t.welcome.businessDesc}</p>
            </div>
          </div>
        </motion.div>

        <motion.div className="welcome__value-prop" variants={item}>
          <p>
            {t.welcome.valueProp1}
            <br />
            {t.welcome.valueProp2}
          </p>
        </motion.div>

        <motion.div variants={item}>
          <Button size="lg" fullWidth onClick={handleGetStarted}>
            {t.welcome.cta}
          </Button>
        </motion.div>

        <motion.p className="welcome__privacy" variants={item}>
          {t.welcome.privacy}
        </motion.p>
      </motion.div>
    </div>
  );
}
