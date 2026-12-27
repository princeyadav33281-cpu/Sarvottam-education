import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './styles.css';

// Password reset links return with ?reset=1
if (new URLSearchParams(window.location.search).has('reset')) {
  window.history.replaceState(null, '', window.location.search + '#/update-password');
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary><HashRouter><AuthProvider><App /></AuthProvider></HashRouter></ErrorBoundary>
  </React.StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}
