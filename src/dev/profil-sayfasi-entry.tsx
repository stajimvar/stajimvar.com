import './profil-sayfasi-sahte-sunucu';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ProfilSayfasiDevFixture } from './ProfilSayfasiDevFixture';
import '../index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProfilSayfasiDevFixture />
  </StrictMode>
);
