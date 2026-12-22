import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Quadro } from './Quadro.tsx';
import './quadro.css';

createRoot(document.getElementById('raiz')!).render(<StrictMode><Quadro /></StrictMode>);
