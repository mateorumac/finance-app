import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui";
import "./WelcomePage.css";
import logoIcon from "../assets/logo.png";

export function WelcomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const { body, documentElement } = document;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevHtmlOverflow = documentElement.style.overflow;
    const prevHtmlOverscroll = documentElement.style.overscrollBehavior;

    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    documentElement.style.overflow = "hidden";
    documentElement.style.overscrollBehavior = "none";

    return () => {
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      documentElement.style.overflow = prevHtmlOverflow;
      documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, []);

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

          <p className="welcome__subtitle">
            Financial clarity for life's big decisions
          </p>
        </div>

        <div className="welcome__features">
          <div className="welcome__feature">
            <span className="welcome__feature-icon">?</span>
            <div>
              <h3>Can I afford to quit my job?</h3>
              <p>See exactly how many months you can sustain yourself</p>
            </div>
          </div>

          <div className="welcome__feature">
            <span className="welcome__feature-icon">?</span>
            <div>
              <h3>What if I move cities?</h3>
              <p>Compare scenarios to understand the real impact</p>
            </div>
          </div>

          <div className="welcome__feature">
            <span className="welcome__feature-icon">?</span>
            <div>
              <h3>Should I start a side business?</h3>
              <p>Model different income streams and see your safety margin</p>
            </div>
          </div>
        </div>

        <div className="welcome__value-prop">
          <p>
            No bank connections. No complex budgets.
            <br />
            Just honest numbers that help you decide.
          </p>
        </div>

        <Button size="lg" fullWidth onClick={handleGetStarted}>
          Get Started
        </Button>

        <p className="welcome__privacy">
          Designed to help you think clearly.
        </p>
      </div>
    </div>
  );
}
