import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import type { User, AuthTokens, AuthState, LoginRequest, RegisterRequest } from '../types';
import { authService } from '../services/auth.service';

interface AuthContextValue extends AuthState {
  loading: boolean;                                        // alias for isLoading
  login:       (credentials: LoginRequest)  => Promise<void>;
  register:    (data: RegisterRequest)      => Promise<void>;
  logout:      ()                           => Promise<void>;
  refreshAuth: ()                           => Promise<void>;
  dispatch:    React.Dispatch<AuthAction>;                 // expose for profile updates
}

type AuthAction =
  | { type: 'AUTH_LOADING' }
  | { type: 'AUTH_SUCCESS'; payload: { user: User; tokens: AuthTokens } }
  | { type: 'AUTH_FAILURE' }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'UPDATE_USER';  payload: User };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_LOADING':
      return { ...state, isLoading: true };
    case 'AUTH_SUCCESS':
      return { isLoading: false, isAuthenticated: true, user: action.payload.user, tokens: action.payload.tokens };
    case 'AUTH_FAILURE':
      return { isLoading: false, isAuthenticated: false, user: null, tokens: null };
    case 'AUTH_LOGOUT':
      return { isLoading: false, isAuthenticated: false, user: null, tokens: null };
    case 'UPDATE_USER':
      return { ...state, user: action.payload };
    default:
      return state;
  }
}

const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: true,
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Restore session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedTokens = localStorage.getItem('sc_tokens');
      if (!storedTokens) {
        dispatch({ type: 'AUTH_FAILURE' });
        return;
      }
      try {
        const tokens: AuthTokens = JSON.parse(storedTokens);
        const user = await authService.getProfile(tokens.accessToken);
        dispatch({ type: 'AUTH_SUCCESS', payload: { user, tokens } });
      } catch {
        localStorage.removeItem('sc_tokens');
        dispatch({ type: 'AUTH_FAILURE' });
      }
    };
    initAuth();
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    dispatch({ type: 'AUTH_LOADING' });
    try {
      const { user, tokens } = await authService.login(credentials);
      localStorage.setItem('sc_tokens', JSON.stringify(tokens));
      dispatch({ type: 'AUTH_SUCCESS', payload: { user, tokens } });
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE' });
      throw error;
    }
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    dispatch({ type: 'AUTH_LOADING' });
    try {
      const { user, tokens } = await authService.register(data);
      localStorage.setItem('sc_tokens', JSON.stringify(tokens));
      dispatch({ type: 'AUTH_SUCCESS', payload: { user, tokens } });
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE' });
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (state.tokens?.refreshToken) {
        await authService.logout(state.tokens.refreshToken);
      }
    } finally {
      localStorage.removeItem('sc_tokens');
      dispatch({ type: 'AUTH_LOGOUT' });
    }
  }, [state.tokens]);

  const refreshAuth = useCallback(async () => {
    if (!state.tokens?.refreshToken) return;
    try {
      const { user, tokens } = await authService.refreshToken(state.tokens.refreshToken);
      localStorage.setItem('sc_tokens', JSON.stringify(tokens));
      dispatch({ type: 'AUTH_SUCCESS', payload: { user, tokens } });
    } catch {
      localStorage.removeItem('sc_tokens');
      dispatch({ type: 'AUTH_LOGOUT' });
    }
  }, [state.tokens]);

  const value: AuthContextValue = {
    ...state,
    loading: state.isLoading,  // convenience alias
    login,
    register,
    logout,
    refreshAuth,
    dispatch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
