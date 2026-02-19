import '@testing-library/jest-dom';
import React from 'react';
import { render as rtlRender } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/authSlice';

// Mock axios
jest.mock('axios', () => ({
  create: jest.fn(() => ({
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      request: { use: jest.fn(), eject: jest.fn() },
      response: { use: jest.fn(), eject: jest.fn() }
    }
  })),
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn()
}));

// Mock react-router-dom
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: '/', search: '' }),
  useParams: () => ({}),
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  Navigate: ({ to }) => <div data-testid="navigate">{to}</div>
}));

// Mock crypto for testing
Object.defineProperty(window, 'crypto', {
  value: {
    getRandomValues: (arr) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    },
    randomUUID: () => 'test-uuid-' + Math.random().toString(36).substr(2, 9)
  }
});

// Global test utilities
export const mockUser = {
  _id: 'user-id-123',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'Learner',
  capabilities: {
    canTeach: false,
    canLearn: true,
    canAdmin: false
  },
  preferences: {
    notifications: true,
    theme: 'light',
    language: 'en'
  }
};

export const mockAdminUser = {
  ...mockUser,
  role: 'Admin',
  capabilities: {
    canTeach: false,
    canLearn: true,
    canAdmin: true
  }
};

export const mockInstructorUser = {
  ...mockUser,
  role: 'Instructor',
  capabilities: {
    canTeach: true,
    canLearn: true,
    canAdmin: false
  }
};

export const mockCourse = {
  _id: 'course-id-123',
  title: 'Test Course',
  description: 'A test course description',
  instructor: {
    _id: 'instructor-id',
    firstName: 'Instructor',
    lastName: 'User'
  },
  category: 'Programming',
  level: 'Beginner',
  price: 49.99,
  rating: 4.5,
  enrollmentCount: 100,
  coverImage: 'https://example.com/cover.jpg',
  sections: [
    {
      _id: 'section-1',
      title: 'Introduction',
      lessons: [
        {
          _id: 'lesson-1',
          title: 'Getting Started',
          content: 'Welcome to the course',
          type: 'video',
          duration: 10
        }
      ]
    }
  ],
  isPublished: true
};

// Custom render function with providers
export const render = (ui, { 
  preloadedState = {}, 
  store = configureStore({ 
    reducer: { auth: authReducer },
    preloadedState 
  }), 
  ...renderOptions 
} = {}) => {
  const Wrapper = ({ children }) => (
    <Provider store={store}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </Provider>
  );
  
  return rtlRender(ui, { wrapper: Wrapper, ...renderOptions });
};

// Mock localStorage
export const mockLocalStorage = (() => {
  let store = {};
  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: jest.fn((i) => Object.keys(store)[i] || null)
  };
})();

Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

// Mock sessionStorage
export const mockSessionStorage = (() => {
  let store = {};
  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    })
  };
})();

Object.defineProperty(window, 'sessionStorage', { value: mockSessionStorage });