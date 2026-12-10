/**
 * ProductCard
 * A product in its own brand: brand colour background and the real logo
 * assets laid out as the product's lockup. The whole card is the link.
 *
 * Launch animation (web version of the SynkOver app launch, ~1.65s):
 *   1. the mark sits centred, then one flat 360° spin      450ms ease-in-out
 *   2. the mark slides left to its lockup position          350ms ease-out
 *   3. the wordmark wipes in from beside the mark           400ms clip + slide
 *   4. one shine band sweeps across, masked to the logo     450ms
 * It plays once on first view, and again on hover/focus (desktop) or
 * tap-and-hold (touch).
 *
 * size:   'compact' (hero) | 'full' (Products section)
 * playOn: 'enter' (first time it scrolls into view) | 'hero' (after the hero load sequence)
 * tilt:   3D tilt toward the cursor plus a light that follows it (full card)
 */

import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../motion/gsap';
import { easeInOut, easeOutPlain, easeSoft } from '../motion/ease';
import { onHeroLoaded } from '../motion/heroLoaded';
import './ProductCard.css';

const MAX_TILT = 4; // degrees
const HOLD_MS = 350;

const ProductCard = ({ product, size = 'full', playOn = 'enter', tilt = false, className = '' }) => {
  const { name, url, brandColor, logo } = product;
  const { mark, text, layout } = logo;

  const cardRef = useRef(null);
  const lockupRef = useRef(null);
  const markRef = useRef(null);
  const clipRef = useRef(null);
  const textRef = useRef(null);
  const bandRef = useRef(null);

  useLayoutEffect(() => {
    const card = cardRef.current;
    let tl;
    const cleanups = [];

    const ctx = gsap.context(() => {
      // Distance that puts the mark in the centre of the lockup (= the card).
      const centreOffset = () => {
        const w = lockupRef.current.offsetWidth;
        const m = markRef.current.offsetWidth;
        return w / 2 - m / 2;
      };

      tl = gsap.timeline({ paused: true });
      tl.fromTo(markRef.current, { x: centreOffset, rotation: 0 }, { rotation: 360, duration: 0.45, ease: easeInOut, immediateRender: true })
        .to(markRef.current, { x: 0, duration: 0.35, ease: easeOutPlain })
        .fromTo(clipRef.current, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: easeSoft, immediateRender: true }, '>')
        .fromTo(textRef.current, { x: '-6%' }, { x: '0%', duration: 0.4, ease: easeSoft, immediateRender: true }, '<')
        .fromTo(bandRef.current, { xPercent: -120 }, { xPercent: 220, duration: 0.45, ease: easeInOut, immediateRender: true }, '>-0.02')
        .set(markRef.current, { rotation: 0 });

      const play = () => {
        if (tl.isActive()) return;
        tl.invalidate().restart();
      };

      // First play.
      if (playOn === 'hero') {
        cleanups.push(onHeroLoaded(play));
      } else {
        const io = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) {
            play();
            io.disconnect();
          }
        }, { threshold: 0.5 });
        io.observe(card);
        cleanups.push(() => io.disconnect());
      }

      // Replays: hover / focus with a mouse, tap-and-hold on touch.
      let holdTimer = 0;
      let downAt = null;
      const onEnter = (e) => {
        if (e.pointerType === 'mouse') play();
      };
      const onFocus = () => {
        if (card.matches(':focus-visible')) play();
      };
      const onDown = (e) => {
        if (e.pointerType !== 'touch') return;
        downAt = { x: e.clientX, y: e.clientY };
        holdTimer = window.setTimeout(play, HOLD_MS);
      };
      const cancelHold = () => {
        window.clearTimeout(holdTimer);
        downAt = null;
      };
      const onMove = (e) => {
        if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10) cancelHold();
      };
      const onContext = (e) => {
        // Long-press is the replay gesture; don't open the link menu on touch.
        if (e.pointerType === 'touch' || downAt) e.preventDefault();
      };

      card.addEventListener('pointerenter', onEnter);
      card.addEventListener('focus', onFocus);
      card.addEventListener('pointerdown', onDown);
      card.addEventListener('pointerup', cancelHold);
      card.addEventListener('pointercancel', cancelHold);
      card.addEventListener('pointermove', onMove);
      card.addEventListener('contextmenu', onContext);
      cleanups.push(() => {
        cancelHold();
        card.removeEventListener('pointerenter', onEnter);
        card.removeEventListener('focus', onFocus);
        card.removeEventListener('pointerdown', onDown);
        card.removeEventListener('pointerup', cancelHold);
        card.removeEventListener('pointercancel', cancelHold);
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('contextmenu', onContext);
      });

      // Tilt toward the cursor, with a light that follows it.
      if (tilt) {
        let raf = 0;
        let last = null;
        const apply = () => {
          raf = 0;
          if (!last) return;
          const r = card.getBoundingClientRect();
          const px = (last.x - r.left) / r.width;
          const py = (last.y - r.top) / r.height;
          card.style.setProperty('--rx', `${(0.5 - py) * 2 * MAX_TILT}deg`);
          card.style.setProperty('--ry', `${(px - 0.5) * 2 * MAX_TILT}deg`);
          card.style.setProperty('--mx', `${px * 100}%`);
          card.style.setProperty('--my', `${py * 100}%`);
        };
        const onTiltMove = (e) => {
          if (e.pointerType !== 'mouse') return;
          last = { x: e.clientX, y: e.clientY };
          card.classList.add('is-tilting');
          if (!raf) raf = requestAnimationFrame(apply);
        };
        const onTiltLeave = () => {
          last = null;
          card.classList.remove('is-tilting');
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        };
        card.addEventListener('pointermove', onTiltMove);
        card.addEventListener('pointerleave', onTiltLeave);
        cleanups.push(() => {
          cancelAnimationFrame(raf);
          card.removeEventListener('pointermove', onTiltMove);
          card.removeEventListener('pointerleave', onTiltLeave);
        });
      }
    }, card);

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, [playOn, tilt]);

  const style = {
    '--brand': brandColor,
    '--mark-ar': mark.width / mark.height,
    '--text-ar': text.width / text.height,
    '--text-x': layout.textX,
    '--text-y': layout.textY,
    '--text-h': layout.textHeight,
    '--mark-url': `url("${mark.src}")`,
    '--text-url': `url("${text.src}")`,
  };

  return (
    <a
      ref={cardRef}
      href={url}
      className={`product-card product-card--${size} ${tilt ? 'product-card--tilt' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
      style={style}
      aria-label={name}
    >
      <span className="product-lockup" ref={lockupRef} aria-hidden="true">
        <img ref={markRef} className="product-mark" src={mark.src} width={mark.width} height={mark.height} alt="" draggable="false" />
        <span ref={clipRef} className="product-text-clip">
          <img ref={textRef} className="product-text" src={text.src} width={text.width} height={text.height} alt="" draggable="false" />
        </span>
        <span className="product-shine">
          <span ref={bandRef} className="product-shine-band" />
        </span>
      </span>
    </a>
  );
};

export default ProductCard;
