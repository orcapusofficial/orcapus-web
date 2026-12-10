/**
 * Orcapus Website - Main Application Component
 * Engineering Every Era
 */

import React, { useLayoutEffect, useRef } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Products from './components/Products';
import Engineering from './components/Engineering';
import Building from './components/Building';
import Philosophy from './components/Philosophy';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { gsap } from './motion/gsap';
import { playHeroIntro } from './motion/heroIntro';
import { initReveals } from './motion/reveals';

function App() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    let stopIntro = () => {};
    const ctx = gsap.context(() => {
      stopIntro = playHeroIntro(rootRef.current);
      initReveals(rootRef.current);
    }, rootRef);
    return () => {
      stopIntro();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={rootRef}>
      <Header />
      <main>
        <Hero />
        <About />
        <Products />
        <Engineering />
        <Building />
        <Philosophy />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export default App;
