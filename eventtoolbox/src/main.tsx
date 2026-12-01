import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes, Providers } from './App';
import './index.css';

const app = (
  <StrictMode>
    <BrowserRouter>
      <Providers>
        <AppRoutes />
      </Providers>
    </BrowserRouter>
  </StrictMode>
);

const root = document.getElementById('root')!;
// Prerendered public pages are hydrated; the workspace shell starts empty.
if (root.firstElementChild) hydrateRoot(root, app, { onRecoverableError: () => {} });
else createRoot(root).render(app);
