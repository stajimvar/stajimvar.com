import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BasvurularimDevFixture } from './BasvurularimDevFixture';
import { supabaseYukle } from '../lib/supabase';
import '../index.css';

/* Şirket izni oturumdan okunuyor; main.tsx burada çalışmadığı için istemci elle yükleniyor. */
void supabaseYukle(() => import('../lib/supabase-istemcisi'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BasvurularimDevFixture />
  </StrictMode>
);
