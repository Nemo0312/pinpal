import './lib/zodConfig';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from 'next-themes';
import { trackChanges } from '@/features/lock/autoBackup';
import { captureInstallPrompt } from '@/lib/install';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { AppRoot } from './app/AppRoot';
import './index.css';
// After index.css: the brand's colour overrides win over the default theme.
import 'virtual:brand.css';

captureInstallPrompt();
trackChanges();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey={THEME_STORAGE_KEY}
    >
      <AppRoot />
    </ThemeProvider>
  </StrictMode>,
);
