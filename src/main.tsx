import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Avoid React StrictMode double-mounting concurrent PixiJS WebGL contexts in dev
createRoot(document.getElementById('root')!).render(<App />);
