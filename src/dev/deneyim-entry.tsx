import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DeneyimDevFixture } from './DeneyimDevFixture';
import '../index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DeneyimDevFixture />
  </StrictMode>
);
