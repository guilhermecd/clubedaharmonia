import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './i18n';
import { Home } from './Home';

const root = document.getElementById('root');
if (!root) throw new Error('Element #root not found in index.html');

createRoot(root).render(
  <StrictMode>
    <Home />
  </StrictMode>,
);
