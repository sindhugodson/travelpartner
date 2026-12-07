import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router';
import Register from '../Register';
import { ThemeProvider } from '../../context/ThemeContext';

test('renders registration fields and submit button', () => {
  render(
    <ThemeProvider>
      <BrowserRouter>
        <Register />
      </BrowserRouter>
    </ThemeProvider>
  );

  expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
});
