import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [flashes, setFlashes] = useState([]);

    const addFlash = useCallback((message, category = 'info') => {
        const id = `${Date.now()}-${Math.random()}`;
        setFlashes((prev) => [...prev, { id, message, category }]);
        setTimeout(() => {
            setFlashes((prev) => prev.filter((f) => f.id !== id));
        }, 6000);
    }, []);

    const dismissFlash = useCallback((id) => {
        setFlashes((prev) => prev.filter((f) => f.id !== id));
    }, []);

    const refreshUser = useCallback(async () => {
        try {
            const res = await fetch('/api/me', { credentials: 'include' });
            const data = await res.json();
            setUser(data.user || null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    const logout = useCallback(async () => {
        try {
            const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
            const data = await res.json();
            setUser(null);
            addFlash(data.message || 'You have been logged out successfully.', 'info');
        } catch {
            setUser(null);
        }
    }, [addFlash]);

    return (
        <AuthContext.Provider value={{ user, setUser, loading, refreshUser, logout, flashes, addFlash, dismissFlash }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
