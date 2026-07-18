import React from 'react';
import { Provider } from 'react-redux';
import { store } from '../store';
import { AppRouter } from '../router/AppRouter';
import { Toaster } from 'react-hot-toast';

export default function App() {
  return (
    <Provider store={store}>
      <AppRouter />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0f172a',
            color: '#f8fafc',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            fontSize: '13px'
          }
        }}
      />
    </Provider>
  );
}
