import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../context/I18nContext";
import { Button } from "../components/ui";
import "./WelcomePage.css";
import logoIcon from "../assets/logo.png";

export function WelcomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate("/snapshot");
    } else {
      navigate("/auth");
    }
  };

  return (
    <div className="welcome">
      <div className="welcome__content page-content">
        <div className="welcome__hero">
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
        </div>

        <div className="welcome__features">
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
        </div>

        <div className="welcome__value-prop">
          <p>
            {t.welcome.valueProp1}
            <br />
            {t.welcome.valueProp2}
          </p>
        </div>

        <Button size="lg" fullWidth onClick={handleGetStarted}>
          {t.welcome.cta}
        </Button>

        <p className="welcome__privacy">{t.welcome.privacy}</p>
      </div>
    </div>
  );
}
