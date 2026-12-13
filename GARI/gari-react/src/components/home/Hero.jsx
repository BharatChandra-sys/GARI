import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useScrollMap } from '../motion';

/*
  One long-exposure photograph of a real launch (NASA/Jamie Adkins, public domain).
  Two plates of the same frame: the sky before ignition, and the finished exposure.
  The finished plate is uncovered from the pad upward, so the light trail burns in,
  and scrolling tilts the camera from the pad to the top of the arc.
  All coordinates below are pixels in the 1600 × 2380 source frame.
*/
const IMG = { w: 1600, h: 2380 };
const PAD = { x: 1175, y: 2230 };
const APOGEE_X = 600;
const TOP_Y = 380; // just above the highest stage trail
const VIEW_TOP = 230; // where the camera comes to rest

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (p, a, b) => {
  const t = clamp((p - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* Frame size → camera: scale, and the pan at the pad and at apogee. */
const cameraFor = (w, h) => {
  const scale = Math.max(w / IMG.w, (h * 1.5) / IMG.h);
  const maxX = IMG.w * scale - w;
  const maxY = IMG.h * scale - h;
  return {
    scale,
    x0: clamp(PAD.x * scale - w * 0.76, 0, maxX),
    x1: clamp(APOGEE_X * scale - w * 0.5, 0, maxX),
    y0: maxY,
    y1: clamp(VIEW_TOP * scale, 0, maxY),
  };
};

const Hero = () => {
  const ref = useRef(null);
  const frameRef = useRef(null);
  const reduce = useReducedMotion();
  const [cam, setCam] = useState(() => cameraFor(window.innerWidth, window.innerHeight));
  const camera = useMotionValue(cam);
  const ignition = useMotionValue(0); // 0 → 1: the trail climbing out of the opening view

  useEffect(() => {
    const el = frameRef.current;
    const measure = () => {
      const next = cameraFor(el.offsetWidth, el.offsetHeight);
      setCam(next);
      camera.set(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [camera]);

  // Light the motor once the photo has decoded and the loader (first visit only) is out of the way.
  useEffect(() => {
    if (reduce) return undefined;
    let controls;
    let timer;
    let alive = true;
    const img = new Image();
    img.src = '/media/hero-flight.webp';
    const go = () => {
      if (!alive) return;
      if (document.querySelector('.boot')) {
        timer = setTimeout(go, 120);
        return;
      }
      controls = animate(ignition, 1, { duration: 2.6, delay: 0.25, ease: [0.5, 0, 0.6, 1] });
    };
    img.decode().catch(() => {}).then(go);
    return () => {
      alive = false;
      clearTimeout(timer);
      if (controls) controls.stop();
    };
  }, [ignition, reduce]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  const tilt = (p) => (reduce ? 0 : smooth(p, 0.04, 0.84));
  const x = useTransform([scrollYProgress, camera], ([p, c]) => -lerp(c.x0, c.x1, tilt(p)));
  const y = useTransform([scrollYProgress, camera], ([p, c]) => -lerp(c.y0, c.y1, tilt(p)));
  // How high the trail has burned, in frame pixels: ahead of the lens at first, then the lens catches up.
  const front = useTransform([scrollYProgress, camera, ignition], ([p, c, lightUp]) => {
    if (reduce) return '-100px';
    // Scrolling before the ignition has played simply hurries it along.
    const ig = Math.max(lightUp, smooth(p, 0, 0.14));
    const top = lerp(c.y0, c.y1, tilt(p));
    const lit = lerp(PAD.y * c.scale, c.y0 - 60, ig);
    const tip = top + lerp(-60, 170 * c.scale, smooth(p, 0.1, 0.45));
    const flown = lerp(tip, TOP_Y * c.scale - 60, smooth(p, 0.6, 0.86));
    return `${(ig < 1 ? Math.max(lit, flown) : flown) - top}px`;
  });

  const introOpacity = useScrollMap(scrollYProgress, [0.2, 0.4], [1, 0]);
  const introVisibility = useTransform(scrollYProgress, (p) => (p < 0.4 ? 'visible' : 'hidden'));
  const endOpacity = useScrollMap(scrollYProgress, [0.46, 0.62], [0, 1]);
  const endVisibility = useTransform(scrollYProgress, (p) => (p > 0.46 ? 'visible' : 'hidden'));

  const size = { width: IMG.w * cam.scale, height: IMG.h * cam.scale };

  return (
    <section
      ref={ref}
      className={`hero theme-dark${reduce ? ' hero--static' : ''}`}
      aria-label="GARI — GITAM Aerospace Rocketry Initiative"
      itemScope
      itemType="https://schema.org/WPHeader"
    >
      <div className="hero-stage">
        <div className="hero-frame" ref={frameRef}>
          <div className="hero-plate">
            <motion.img src="/media/hero-sky.webp" alt="" style={{ x, y, ...size }} />
          </div>
          <motion.div className="hero-plate hero-plate--flight" style={{ '--front': front }}>
            <motion.img
              src="/media/hero-flight.webp"
              alt="Long-exposure photograph of a sounding rocket launch at night: a bright trail climbs from the pad and arcs over among the stars"
              fetchPriority="high"
              style={{ x, y, ...size }}
            />
          </motion.div>
        </div>

        <motion.div
          className="hero-copy container"
          style={reduce ? undefined : { opacity: introOpacity, visibility: introVisibility }}
        >
          <h1 className="hero-title" itemProp="headline">
            <span className="sr-only">GARI — GITAM Aerospace Rocketry Initiative. </span>
            <span>We build rockets</span> <span>that leave</span> <span>the ground.</span>
          </h1>
          <p className="hero-sub" itemProp="description">
            GARI is the student rocketry team at GITAM University, Hyderabad. Thirty of us,
            one solid‑motor rocket, and a satellite the size of a drinks can.
          </p>
          <div className="actions">
            <Link to="/competitions#rocket" className="btn btn--primary">See our rocket</Link>
            <Link to="/apply" className="link">Join the team</Link>
          </div>
        </motion.div>

        {!reduce && (
          <motion.div
            className="hero-copy hero-copy--end container"
            style={{ opacity: endOpacity, visibility: endVisibility }}
          >
            <div className="hero-end">
              <p className="hero-end-title"><span>That one is NASA’s.</span> <span>Ours is built for one kilometre.</span></p>
              <p className="hero-sub">
                Our rocket cleared its Critical Design Review in September 2026. It is designed
                to climb 1 km and come home on two parachutes.
              </p>
              <div className="actions">
                <Link to="/sponsors" className="link">Back the launch</Link>
              </div>
            </div>
          </motion.div>
        )}

        <p className="hero-credit container">
          Photo: NASA/Jamie Adkins, Wallops Island, June 2013
        </p>
      </div>

      <p className="sr-only">
        GARI (GITAM Aerospace Rocketry Initiative) is GITAM University's student aerospace and
        rocketry team, competing in IN-SPACe CAN-7USAT 2026 and the IN-SPACe Model Rocketry India
        Student Competition 2026. Rocket CDR cleared; CanSat PDR cleared.
      </p>
    </section>
  );
};

export default Hero;
