import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, Variants } from 'framer-motion';
import { useNavigation } from '../../context/NavigationContext';
import './AnimatedOutlet.css';

// Slide distance in pixels
const SLIDE_DISTANCE = 50;

// Animation variants with direction support
const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? SLIDE_DISTANCE : -SLIDE_DISTANCE,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -SLIDE_DISTANCE : SLIDE_DISTANCE,
    opacity: 0,
  }),
};

// Fade-only variants for reduced motion
const fadeVariants: Variants = {
  enter: {
    opacity: 0,
  },
  center: {
    opacity: 1,
  },
  exit: {
    opacity: 0,
  },
};

// Transition settings
const transition = {
  duration: 0.25,
  ease: [0.25, 0.1, 0.25, 1], // Custom easeOut
};

const reducedMotionTransition = {
  duration: 0.15,
  ease: 'easeOut',
};

export function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const { direction, prefersReducedMotion } = useNavigation();

  // Choose variants based on motion preference
  const variants = prefersReducedMotion ? fadeVariants : slideVariants;
  const activeTransition = prefersReducedMotion ? reducedMotionTransition : transition;

  return (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <motion.div
        key={location.pathname}
        className="animated-page"
        custom={direction}
        variants={variants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={activeTransition}
      >
        {outlet}
      </motion.div>
    </AnimatePresence>
  );
}
