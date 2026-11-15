import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as api from "./api";

interface AuthState {
  user: api.User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, name: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.User | null>(null);
  // Se há token guardado, temos de perguntar à API quem és antes de decidir.
  const [loading, setLoading] = useState(api.getToken() !== null);

  useEffect(() => {
    api.setUnauthorizedHandler(() => setUser(null));
    if (!api.getToken()) return;
    api
      .getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    await api.login(email, password);
    setUser(await api.getMe());
  }

  async function register(email: string, name: string, password: string) {
    await api.register(email, name, password);
    setUser(await api.getMe());
  }

  function logout() {
    api.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth tem de ser usado dentro do AuthProvider");
  return ctx;
}
