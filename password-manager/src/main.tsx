import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import { TrpcProvider } from './providers/TrpcProvider';
import App from './app/app';
import './styles.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <StrictMode>
    <TrpcProvider>
      <App />
    </TrpcProvider>
  </StrictMode>
);
