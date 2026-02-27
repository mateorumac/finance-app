import { useTranslation } from '../../context/I18nContext';
import './StepIndicator.css';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
}

export function StepIndicator({ currentStep, totalSteps, labels }: StepIndicatorProps) {
  const { t } = useTranslation();
  return (
    <div className="step-indicator">
      <div className="step-indicator__dots">
        {Array.from({ length: totalSteps }, (_, i) => {
          const stepNumber = i + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;

          return (
            <div
              key={i}
              className={`step-indicator__dot ${
                isCompleted ? 'step-indicator__dot--completed' : ''
              } ${isCurrent ? 'step-indicator__dot--current' : ''}`}
              aria-label={t.ui.stepAriaLabel.replace('{step}', String(stepNumber)) + (labels?.[i] ? `: ${labels[i]}` : '')}
            >
              {isCompleted && (
                <svg
                  className="step-indicator__check"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="3,8 6.5,11.5 13,5" />
                </svg>
              )}
            </div>
          );
        })}
      </div>
      <span className="step-indicator__text">
        {t.ui.stepProgress.replace('{step}', String(currentStep)).replace('{total}', String(totalSteps))}
      </span>
    </div>
  );
}
