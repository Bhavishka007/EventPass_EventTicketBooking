import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const AuthContext = createContext(null);

const KEYS = { token: 'eventpass_token', refresh: 'eventpass_refresh', user: 'eventpass_user' };

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Refs always hold the latest values, so authFetch never uses a stale token
  const tokenRef = useRef(null);
  const refreshPromiseRef = useRef(null);

  const saveSession = useCallback((userData, accessToken, refreshToken) => {
    tokenRef.current = accessToken;
    setUser(userData);
    setToken(accessToken);
    localStorage.setItem(KEYS.token, accessToken);
    localStorage.setItem(KEYS.user, JSON.stringify(userData));
    if (refreshToken) localStorage.setItem(KEYS.refresh, refreshToken);
  }, []);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setUser(null);
    setToken(null);
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  }, []);

  // login(user, accessToken, refreshToken) – called by the Login and Register pages
  const login = saveSession;

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(KEYS.refresh);
    clearSession();
    if (refreshToken) {
      // Tell the server to revoke the refresh token (fire and forget)
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
  }, [clearSession]);

  // Uses the refresh token to get a new access token.
  // If several requests fail at the same time they all share ONE refresh call.
  const refreshAccessToken = useCallback(() => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;

    const refreshToken = localStorage.getItem(KEYS.refresh);
    if (!refreshToken) return Promise.resolve(null);

    refreshPromiseRef.current = (async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        tokenRef.current = data.accessToken;
        setToken(data.accessToken);
        localStorage.setItem(KEYS.token, data.accessToken);
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    return refreshPromiseRef.current;
  }, []);

  // fetch() wrapper for protected API calls:
  //  1. adds the Authorization header
  //  2. if the access token has expired (401) -> refreshes it and retries ONCE
  //  3. if refreshing fails -> the session is over, the user is logged out
  const authFetch = useCallback(
    async (url, options = {}) => {
      const send = (accessToken) =>
        fetch(url, {
          ...options,
          headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
            Authorization: `Bearer ${accessToken}`,
          },
        });

      let res = await send(tokenRef.current);
      if (res.status === 401) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          res = await send(newToken);
        } else {
          clearSession();
        }
      }
      return res;
    },
    [refreshAccessToken, clearSession]
  );

  // On first load: restore the session from localStorage and verify it with the server
  useEffect(() => {
    const storedToken = localStorage.getItem(KEYS.token);
    const storedUser = localStorage.getItem(KEYS.user);

    if (!storedToken || !storedUser) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    try {
      tokenRef.current = storedToken;
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    } catch {
      clearSession();
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const res = await authFetch('/api/auth/me'); // refreshes automatically if expired
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setUser(data.user);
            localStorage.setItem(KEYS.user, JSON.stringify(data.user));
          }
        }
        // 401 -> authFetch already cleared the session
      } catch {
        // Server unreachable: keep the stored session, requests will fail with their own errors
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authFetch, clearSession]);

  const isAuthenticated = !!token && !!user;

  return (
    <AuthContext.Provider value={{ user, token, login, logout, authFetch, isAuthenticated, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
