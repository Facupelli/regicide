import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { warmCardArtwork } from './game/cards/artwork.ts';
import App from './App.tsx';
import { PreferenceProvider } from './game/Preferences.tsx';
import { MotionConfig } from 'motion/react';
import { GamePresentationProvider } from './game/presentation/GamePresentationProvider.tsx';

window.addEventListener('load', warmCardArtwork, { once: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <PreferenceProvider>
        <GamePresentationProvider>
          <App />
        </GamePresentationProvider>
      </PreferenceProvider>
    </MotionConfig>
  </StrictMode>,
);
