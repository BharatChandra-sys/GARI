import React from 'react';
import { motion } from 'framer-motion';
import { ease } from '../motion';

const draw = (delay, duration = 1.4) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: 1, opacity: 1 },
  transition: { pathLength: { duration, ease: ease.inOut, delay }, opacity: { duration: 0.2, delay } },
});

const BODY = 'M100 210 C 190 180 290 158 370 156 L 570 156 L 600 148 L 1100 148 L 1100 272 L 600 272 L 570 264 L 370 264 C 290 262 190 240 100 210 Z';

/*
  Side elevation traced from the CDR geometry. Callouts carry only reviewed data.
  upright: nose up (rotated into a 420 × 1200 box). focus: [x0, x1] span along the body to tint.
*/
const Blueprint = ({ labels = true, animate = true, upright = false, focus }) => {
  const d = (delay, dur) => (animate ? draw(delay, dur) : {});
  const art = (
    <>
      {focus && (
        <>
          <defs>
            <clipPath id="bp-body-clip"><path d={BODY} /></clipPath>
          </defs>
          {/* Clip on a static group: motion's x is a transform, which would drag a clip set on the rect. */}
          <g clipPath="url(#bp-body-clip)">
            <motion.rect
              className="bp-focus"
              y="0"
              height="420"
              initial={false}
              animate={{ attrX: focus[0], width: focus[1] - focus[0] }}
              transition={{ type: 'spring', stiffness: 140, damping: 24 }}
            />
          </g>
        </>
      )}
      {drawing(d, labels)}
    </>
  );
  return (
    <svg className="bp" viewBox={upright ? '0 0 420 1200' : '0 0 1200 420'} fill="none" aria-hidden="true">
      {upright ? <g transform="translate(420 0) rotate(90)">{art}</g> : art}
    </svg>
  );
};

const drawing = (d, labels) => (
  <>
      <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        <motion.path {...d(0.2, 1.8)} d={BODY} />
        <motion.path {...d(0.9, 0.5)} d="M370 156 V 264 M570 156 V 264 M600 148 V 272" opacity="0.55" />
        <motion.path {...d(1.1, 0.9)} d="M790 148 L 925 52 L 1105 52 L 1045 148" />
        <motion.path {...d(1.1, 0.9)} d="M790 272 L 925 368 L 1105 368 L 1045 272" />
        <motion.path {...d(1.3, 0.6)} d="M790 210 L 1100 205 V 215 Z" opacity="0.7" />
        <motion.path {...d(1.5, 0.5)} d="M1100 186 H 1122 V 234 H 1100" />
      </g>
      <g className="bp-accent" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <motion.path {...d(1.6, 0.8)} strokeDasharray="6 6" d="M900 182 H 1100 V 238 H 900 Z" />
        <motion.path {...d(1.2, 1.2)} strokeDasharray="14 5 2 5" d="M60 210 H 1160" opacity="0.5" />
        {labels && (
          <g className="bp-leaders">
            <motion.path {...d(2, 0.5)} d="M235 182 V 92 H 300" />
            <motion.path {...d(2.1, 0.5)} d="M470 264 V 338 H 520" />
            <motion.path {...d(2.2, 0.5)} d="M690 148 V 78 H 610" />
            <motion.path {...d(2.3, 0.5)} d="M1000 238 V 392 H 930" />
          </g>
        )}
      </g>
  </>
);

export default Blueprint;
