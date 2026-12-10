/**
 * Contact Component
 * Contact form, submitted to Netlify Forms (form name "contact"). The
 * hidden static form in index.html must list the same fields.
 */

import React, { useState } from 'react';
import RevealHeading from './RevealHeading';
import './Contact.css';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  
  const [status, setStatus] = useState({
    type: '', // 'success', 'error', or ''
    message: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus({ type: '', message: '' });

    try {
      const botField = e.target.elements['bot-field']?.value || '';
      const response = await fetch('/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ 'form-name': 'contact', ...formData, 'bot-field': botField }).toString()
      });

      if (response.ok) {
        setStatus({
          type: 'success',
          message: 'Your message has been sent to Orcapus.'
        });
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        setFormData({ name: '', email: '', message: '' });
      } else {
        setStatus({
          type: 'error',
          message: 'Failed to send message. Please try again.'
        });
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: 'Failed to connect to server. Please try again later.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="contact section">
      <div className="container">
        <RevealHeading className="section-title" text="Get In Touch" />
        
        <div className="contact-content">
          <div className="contact-info" data-reveal="fade">
            <p className="contact-text">
              Interested in working together or learning more about what we're building?
            </p>
            <p className="contact-email">
              <a href="mailto:contact@orcapus.com">contact@orcapus.com</a>
            </p>
          </div>

          <form className="contact-form" name="contact" onSubmit={handleSubmit} data-reveal="fade">
            {/* Honeypot for Netlify Forms: hidden from people and screen readers. */}
            <div className="visually-hidden" aria-hidden="true">
              <label>
                Don't fill this out
                <input name="bot-field" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                placeholder="Your name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                placeholder="your@email.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                placeholder="Tell us about your project or inquiry..."
                minLength={10}
              />
            </div>

            {status.message && (
              <div className={`form-status ${status.type}`}>
                {status.message}
              </div>
            )}

            <button 
              type="submit" 
              className={`button-primary ${isSubmitting ? 'loading' : ''} ${success ? 'success' : ''}`}
              disabled={isSubmitting}
            >
              {isSubmitting ? '' : success ? '✓ Sent!' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default Contact;
