// Intersection Observer for scroll-based reveals
export const initScrollReveal = () => {
  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
      }
    });
  }, observerOptions);

  // Observe all sections
  const sections = document.querySelectorAll('.section, .engineering-card, .building-item, .principle, .footer');
  sections.forEach(section => {
    observer.observe(section);
    // Immediately reveal if already in viewport
    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      section.classList.add('in-view');
    }
  });

  return observer;
};

// Scroll progress indicator
export const initScrollProgress = () => {
  const progressBar = document.getElementById('scroll-progress');
  if (!progressBar) return;

  const updateProgress = () => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = (scrollTop / scrollHeight) * 100;
    progressBar.style.width = `${progress}%`;
  };

  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
};

// Cursor parallax effect
export const initCursorParallax = () => {
  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  const animate = () => {
    // Smooth following
    currentX += (mouseX - currentX) * 0.05;
    currentY += (mouseY - currentY) * 0.05;

    const parallaxElements = document.querySelectorAll('.parallax-element');
    parallaxElements.forEach(el => {
      const speed = parseFloat(el.dataset.speed) || 1;
      const x = currentX * speed * 20;
      const y = currentY * speed * 20;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });

    requestAnimationFrame(animate);
  };

  animate();
};

// Initialize all animations
export const initAllAnimations = () => {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initScrollReveal();
      initScrollProgress();
      initCursorParallax();
    });
  } else {
    initScrollReveal();
    initScrollProgress();
    initCursorParallax();
  }
};
