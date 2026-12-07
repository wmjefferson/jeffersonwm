(() => {
  const script = document.currentScript;
  const measurementId = script?.dataset.gaMeasurementId || '';
  const targetId = script?.dataset.consentTarget || 'analytics-consent';
  const preferenceKey = 'jeffersonwm_analytics_consent';
  const domain = window.location.hostname === 'jeffersonwm.com' || window.location.hostname.endsWith('.jeffersonwm.com')
    ? '; Domain=.jeffersonwm.com'
    : '';

  const readPreference = () => {
    const match = document.cookie.match(new RegExp(`(?:^|; )${preferenceKey}=([^;]*)`));
    if (match) return decodeURIComponent(match[1]);
    try { return window.localStorage.getItem(preferenceKey); } catch { return null; }
  };

  const savePreference = (value) => {
    document.cookie = `${preferenceKey}=${encodeURIComponent(value)}; Max-Age=31536000; Path=/; SameSite=Lax; Secure${domain}`;
    try { window.localStorage.setItem(preferenceKey, value); } catch { /* Cookie storage remains the primary setting. */ }
  };

  const enableAnalytics = () => {
    if (!measurementId.startsWith('G-') || document.querySelector('[data-jeffersonwm-analytics]')) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    const analyticsScript = document.createElement('script');
    analyticsScript.async = true;
    analyticsScript.dataset.jeffersonwmAnalytics = 'true';
    analyticsScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(analyticsScript);
    window.gtag('js', new Date());
    window.gtag('config', measurementId);
  };

  const addStyles = () => {
    if (document.getElementById('analytics-consent-styles')) return;
    const styles = document.createElement('style');
    styles.id = 'analytics-consent-styles';
    styles.textContent = `
      .analytics-consent { margin-top: .7rem; color: #111827; font: 500 .76rem/1.25 system-ui, sans-serif; letter-spacing: .01em; }
      .analytics-consent__prompt, .analytics-consent__saved { display: inline-flex; align-items: center; gap: .42rem; padding: .46rem .58rem; border: 1px solid rgba(17,24,39,.55); background: rgba(255,255,255,.92); box-shadow: 0 1px 5px rgba(17,24,39,.08); }
      .analytics-consent button { appearance: none; border: 0; padding: 0; color: inherit; background: transparent; font: inherit; text-decoration: underline; cursor: pointer; }
      .analytics-consent button:hover, .analytics-consent button:focus-visible { color: #3356d6; }
      .analytics-consent__saved { opacity: 1; transition: opacity .35s ease; }
      .analytics-consent__saved.is-fading { opacity: 0; }
    `;
    document.head.appendChild(styles);
  };

  const setup = () => {
    if (readPreference() === 'yes') {
      enableAnalytics();
      return;
    }
    if (readPreference() === 'no') return;

    const target = document.getElementById(targetId);
    if (!target) return;
    addStyles();
    target.classList.add('analytics-consent');
    target.innerHTML = '<span class="analytics-consent__prompt">Analytic Cookies: <button type="button" data-consent="yes">(Yes)</button> <button type="button" data-consent="no">(No)</button></span>';
    target.addEventListener('click', (event) => {
      const button = event.target.closest('[data-consent]');
      if (!button) return;
      const preference = button.dataset.consent;
      savePreference(preference);
      if (preference === 'yes') enableAnalytics();
      target.innerHTML = '<span class="analytics-consent__saved">Your preferences have been recorded</span>';
      window.setTimeout(() => {
        target.querySelector('.analytics-consent__saved')?.classList.add('is-fading');
      }, 1000);
      window.setTimeout(() => { target.replaceChildren(); }, 1400);
    }, { once: true });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
