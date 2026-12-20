import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initializeNativePlatform } from './services/nativePlatformService.ts';

void initializeNativePlatform();

createRoot(document.getElementById('root')!).render(<App />);
