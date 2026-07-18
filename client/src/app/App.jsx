import React from 'react';
import { AppRouter } from '../router/AppRouter.jsx';
import { Provider } from 'react-redux';
import { store } from '../store';
import { Toaster } from 'react-hot-toast';

export default function App() {
  return (
    <Provider store={store}>
      <AppRouter />
      <Toaster position="top-right" />
    </Provider>
  );
}
