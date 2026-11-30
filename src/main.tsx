import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';
import { initSentry } from './lib/sentry';

// Birinchi bo'lib: render paytidagi xatolar ham ushlansin.
initSentry();

try {
  if (window.Telegram?.WebApp) {
    const webApp = window.Telegram.WebApp;
    webApp.ready();
    webApp.expand();

    // Since Bot API 7.7 a downward swipe anywhere in the app minimises or closes it.
    // People scroll the chat and the topic cards downward all the time, and closing
    // mid-call drops the partner too. The app has its own close and back controls,
    // so the swipe gesture is turned off. Older clients lack the method, hence the
    // version check — calling it there only logs a warning.
    if (webApp.isVersionAtLeast?.('7.7')) webApp.disableVerticalSwipes?.();
  }
} catch (e) {
  console.warn('Telegram WebApp not available:', e);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
