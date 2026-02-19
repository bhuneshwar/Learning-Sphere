import authReducer, { loginSuccess, logout } from '../../store/authSlice';

describe('authSlice', () => {
  const initialState = {
    user: null,
    token: null
  };

  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('should have null user and token', () => {
      const state = authReducer(undefined, { type: 'unknown' });
      expect(state.user).toBeNull();
      expect(state.token).toBeNull();
    });
  });

  describe('loginSuccess', () => {
    const mockUser = {
      _id: 'user-id-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      role: 'Learner'
    };

    const mockToken = 'mock-jwt-token';

    it('should set user and token on login success', () => {
      const action = loginSuccess({ user: mockUser, token: mockToken });
      const state = authReducer(initialState, action);

      expect(state.user).toEqual(mockUser);
      expect(state.token).toEqual(mockToken);
    });

    it('should persist user to localStorage', () => {
      const action = loginSuccess({ user: mockUser, token: mockToken });
      authReducer(initialState, action);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'user',
        JSON.stringify(mockUser)
      );
    });

    it('should persist token to localStorage', () => {
      const action = loginSuccess({ user: mockUser, token: mockToken });
      authReducer(initialState, action);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'token',
        mockToken
      );
    });

    it('should replace existing user on subsequent login', () => {
      const existingState = {
        user: { _id: 'old-user', email: 'old@test.com' },
        token: 'old-token'
      };

      const newUser = { _id: 'new-user', email: 'new@test.com' };
      const action = loginSuccess({ user: newUser, token: 'new-token' });
      const state = authReducer(existingState, action);

      expect(state.user._id).toBe('new-user');
      expect(state.token).toBe('new-token');
    });
  });

  describe('logout', () => {
    const mockUser = {
      _id: 'user-id-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      role: 'Learner'
    };

    it('should clear user and token on logout', () => {
      const stateWithUser = {
        user: mockUser,
        token: 'mock-token'
      };

      const action = logout();
      const state = authReducer(stateWithUser, action);

      expect(state.user).toBeNull();
      expect(state.token).toBeNull();
    });

    it('should remove user from localStorage', () => {
      const stateWithUser = {
        user: mockUser,
        token: 'mock-token'
      };

      const action = logout();
      authReducer(stateWithUser, action);

      expect(localStorage.removeItem).toHaveBeenCalledWith('user');
    });

    it('should remove token from localStorage', () => {
      const stateWithUser = {
        user: mockUser,
        token: 'mock-token'
      };

      const action = logout();
      authReducer(stateWithUser, action);

      expect(localStorage.removeItem).toHaveBeenCalledWith('token');
    });

    it('should return initial state when logging out from any state', () => {
      const anyState = {
        user: { _id: 'any', email: 'any@test.com' },
        token: 'any-token'
      };

      const action = logout();
      const state = authReducer(anyState, action);

      expect(state).toEqual(initialState);
    });
  });

  describe('reducers', () => {
    it('should handle unknown action types', () => {
      const state = authReducer(initialState, { type: 'unknown' });
      expect(state).toEqual(initialState);
    });
  });
});