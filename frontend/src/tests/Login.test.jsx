import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

describe('EduTrack LoginPage', () => {
  test('renders login form and fills demo student credentials on click', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('EduTrack LMS')).toBeInTheDocument();
    const studentBtn = screen.getByRole('button', { name: 'Student' });
    fireEvent.click(studentBtn);
    expect(screen.getByPlaceholderText('you@edutrack.edu')).toHaveValue('student@edutrack.edu');
  });
});
