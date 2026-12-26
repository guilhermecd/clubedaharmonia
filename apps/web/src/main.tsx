import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './i18n';
import { App } from './App';
import { installAudioWake } from './audio/audio-context';

const root = document.getElementById('root');
if (!root) throw new Error('Element #root not found in index.html');

installAudioWake();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
