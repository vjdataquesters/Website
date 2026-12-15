import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { motion, useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";

import router from "./pages";

import Header from "./components/Header";
// import ConvergenceMarquee from "./components/ConvergenceMarquee";
import ScrollToTop from "./components/ScrollToTop";
import Loading from "./components/Loading";
import Footer from "./components/Footer";
import AnniversaryDiary from "./components/AnniversaryDiary";
// import { PromoDiv } from "./components/PromoDiv";
import events from "./data/events";
import {
  introFadeStart,
  introFadeDuration,
  introRevealDelay,
  headerRevealDelay,
  pageRevealDelay,
  introFallbackMs,
} from "./config/animationConfig";

const loadingAnimationBlacklist = [
  "/join",
  "/admin",
  "/hit",
  "/hit-gen-qr-ultrasecretendpoint",
  "/register",
  "/register/ssd",
  "/events/SSD/submissions",
  "/hit-vol-2k26/control",
];
const headerBlacklist = [
  "/join",
  "/hit",
  "/register",
  "/register/ssd",
  "/farewell-2k26",
  "/hit-vol-2k26/control",
];
const promoBlacklist = [
  "/hit",
  "/hit-gen-qr-ultrasecretendpoint",
  "/register",
  "/register/ssd",
  "/hit-vol-2k26/control",
];

if (typeof window !== "undefined" && window.isInitialLoad === undefined) {
  window.isInitialLoad = true;
}

function DynamicComponent({ Component, blacklist = [], ...props }) {
  const { pathname: currentPath } = useLocation();

  return (
    <>
      {!blacklist.some((path) => path === currentPath) && (
        <Component {...props} />
      )}
    </>
  );
}

DynamicComponent.propTypes = {
  Component: PropTypes.elementType.isRequired,
  blacklist: PropTypes.arrayOf(PropTypes.string),
};


function MainContentLayout({ children }) {
  const { pathname: currentPath } = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const isBlacklisted = loadingAnimationBlacklist.some(
    (path) => path === currentPath,
  );
  const isInitialRef = useRef(
    typeof window !== "undefined" && window.isInitialLoad,
  );
  const isInitial = isInitialRef.current;

  return (
    <motion.div
      className="flex flex-col min-h-screen bg-[#f8f9fa]"
      initial={isInitial && !isBlacklisted ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{
        duration: shouldReduceMotion ? 0.5 : introFadeDuration,
        delay: isBlacklisted || !isInitial ? 0 : pageRevealDelay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}

function HeaderWrapper({ children, landingReady }) {
  const { pathname: currentPath } = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const isBlacklisted = headerBlacklist.some((path) => path === currentPath);
  const isInitialRef = useRef(
    typeof window !== "undefined" && window.isInitialLoad,
  );
  const isInitial = isInitialRef.current;

  return (
    // Deliberately animating opacity only here, never `transform` (no y/scale).
    // This div is `position: sticky` and wraps Header's off-canvas mobile nav
    // menu (`position: fixed`). Per the CSS spec, any ancestor with an active
    // `transform` becomes the containing block for `position: fixed`
    // descendants — so animating transform here was hijacking the mobile
    // menu's positioning for the ~1s the intro animation played, pushing it
    // (and the page's effective viewport) far off to the right on phones.
    <motion.div
      initial={isInitial && !isBlacklisted ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{
        duration: 0.8,
        delay: isBlacklisted || !isInitial ? 0 : headerRevealDelay,
        ease: "easeOut",
      }}
      className="sticky top-0 left-0 w-full z-[102] pointer-events-none"
      style={{ background: currentPath === "/" && !landingReady ? "#0f323f" : undefined }}
    >
      <div className="pointer-events-auto flex flex-col w-full" style={{ visibility: currentPath === "/" && !landingReady ? "hidden" : "visible" }}>{children}</div>
    </motion.div>
  );
}

function DiaryWrapper({ landingReady, load }) {
  const { pathname } = useLocation();
  const ready = pathname === "/"
    ? landingReady
    : !load || loadingAnimationBlacklist.includes(pathname);
  return ready ? <AnniversaryDiary /> : null;
}

DiaryWrapper.propTypes = {
  landingReady: PropTypes.bool.isRequired,
  load: PropTypes.bool.isRequired,
};

function App() {
  const [landingReady, setLandingReady] = useState(false);
  const [load, setLoad] = useState(true);
  const fallbackTimer = useRef(null);

  useEffect(() => {
    fallbackTimer.current = setTimeout(() => {
      setLoad(false);
      if (typeof window !== "undefined") {
        window.isInitialLoad = false;
      }
    }, introFallbackMs);

    return () => clearTimeout(fallbackTimer.current);
  }, []);

  const handleIntroComplete = () => {
    if (fallbackTimer.current) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
    setLoad(false);
    if (typeof window !== "undefined") {
      window.isInitialLoad = false;
    }
  };

  /*
  function PromoSection() {
    return (
      <div className="fixed bottom-2 left-2 right-2 sm:left-auto md:bottom-14 z-20 flex flex-row sm:flex-col justify-end sm:justify-start gap-2 overflow-x-auto sm:overflow-visible [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {events.upcoming.map((e, i) => (
          <PromoDiv
            key={i}
            eventName={e.name}
            eventLink={e.link}
            eventStatus="upcoming"
          />
        ))}
      </div>
    );
  }
  */

  return (
    <Router>
      <Analytics />
      <DiaryWrapper landingReady={landingReady} load={load} />
      <DynamicComponent
        Component={Loading}
        blacklist={loadingAnimationBlacklist}
        load={load}
        onComplete={handleIntroComplete}
      />
      <HeaderWrapper landingReady={landingReady}>
        <DynamicComponent Component={Header} blacklist={headerBlacklist} />
        {/* <DynamicComponent
          Component={ConvergenceMarquee}
          blacklist={headerBlacklist}
        /> */}
      </HeaderWrapper>
      <ScrollToTop />
      <MainContentLayout>
        <Routes>
          {router.map((route, index) => (
            <Route
              key={index}
              path={route.path}
              element={<route.component introReady={!load} onLandingReady={(ready = true) => setLandingReady(ready)} />}
            />
          ))}
        </Routes>
      </MainContentLayout>
      {/* <DynamicComponent Component={PromoSection} blacklist={promoBlacklist} /> */}
      <DynamicComponent Component={Footer} blacklist={headerBlacklist} />
    </Router>
  );
}

export default App;
