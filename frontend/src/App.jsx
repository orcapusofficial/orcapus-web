/**
 * Orcapus Website - Main Application Component
 * Engineering Every Era
 */

import React from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Products from './components/Products';
import Engineering from './components/Engineering';
import Building from './components/Building';
import Philosophy from './components/Philosophy';
import Contact from './components/Contact';
import Footer from './components/Footer';

function App() {
  return (
    <>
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
    </>
  );
}

export default App;
