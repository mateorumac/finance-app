import { useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, motion, type Variants, type Transition } from "framer-motion";
import { useNavigation } from "../../context/NavigationContext";
import "./AnimatedOutlet.css";

const SLIDE_DISTANCE = 50;

// Swipe navigation: horizontal slide based on direction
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

// Non-swipe navigation: subtle fade with slight vertical lift
const fadeUpVariants: Variants = {
  enter: {
    opacity: 0,
    y: 8,
  },
  center: {
    opacity: 1,
    y: 0,
  },
  exit: {
    opacity: 0,
    y: -4,
  },
};

// Reduced motion: simple fade only
const fadeVariants: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

const transition: Transition = {
  duration: 0.25,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

const reducedMotionTransition: Transition = {
  duration: 0.15,
  ease: "easeOut",
};

export function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const { direction, intent, prefersReducedMotion } = useNavigation();

  // Choose variants based on reduced motion preference and navigation intent
  let variants: Variants;
  if (prefersReducedMotion) {
    variants = fadeVariants;
  } else if (intent === 'swipe') {
    variants = slideVariants;
  } else {
    variants = fadeUpVariants;
  }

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
