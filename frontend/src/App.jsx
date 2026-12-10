/**
 * Orcapus Website - Main Application Component
 * Engineering Every Era
 */

import React from 'react';
import Hero from './components/Hero';
import About from './components/About';
import Engineering from './components/Engineering';
import Building from './components/Building';
import Philosophy from './components/Philosophy';
import Contact from './components/Contact';
import Footer from './components/Footer';

function App() {
  return (
    <div className="App">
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
