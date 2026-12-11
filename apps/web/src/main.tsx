import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';
import './i18n';
import { Inicio } from './Inicio';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Elemento #raiz não encontrado em index.html');

createRoot(raiz).render(
  <StrictMode>
    <Inicio />
  </StrictMode>,
);
