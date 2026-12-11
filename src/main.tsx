import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

(window as unknown as {__MC_APP_BOOTED__?: boolean}).__MC_APP_BOOTED__ = true;
createRoot(document.getElementById('root')!).render(<App />);
