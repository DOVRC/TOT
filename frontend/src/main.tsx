import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRouter } from './app/router';
import { getFirebaseRuntime } from './services/firebase/app';
import './styles/index.css';

// Initialize Firebase eagerly when configured; never block rendering if missing.
getFirebaseRuntime();

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root was not found');
}

createRoot(root).render(
  <StrictMode>
    <AppRouter />
  </StrictMode>,
);
