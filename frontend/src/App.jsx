/**
 * Orcapus Website - Main Application Component
 * Engineering Every Era
 */

import React, { useEffect } from 'react';
import Hero from './components/Hero';
import About from './components/About';
import Engineering from './components/Engineering';
import Building from './components/Building';
import Philosophy from './components/Philosophy';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { initAllAnimations } from './utils/animations';
import './index.css';

function App() {
  useEffect(() => {
    initAllAnimations();
  }, []);

  return (
    <div className="App">
      <div id="scroll-progress" className="scroll-progress"></div>
      <Hero />
      <About />
      <Engineering />
      <Building />
      <Philosophy />
      <Contact />
      <Footer />
    </div>
  );
}

export default App;
