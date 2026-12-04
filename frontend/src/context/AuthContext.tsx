
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import api from "../services/api";

interface AuthContextType {
  isAuthenticated: boolean;
  role: string | null;
  mustChangePassword: boolean;
  setPasswordChanged: () => void;
  login: (username: string, password: string) => Promise<string>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(
    !!sessionStorage.getItem("access_token")
  );

  const [role, setRole] = useState<string | null>(
    sessionStorage.getItem("role")
  );
  const [mustChangePassword, setMustChangePassword] = useState(sessionStorage.getItem("must_change_password") === "true");

  const login = async (username: string, password: string): Promise<string> => {
    const response = await api.post("/accounts/login/", {
      username,
      password,
    });

    sessionStorage.setItem("access_token", response.data.access);
    sessionStorage.setItem("refresh_token", response.data.refresh);
    sessionStorage.setItem("role", response.data.role);
    sessionStorage.setItem("must_change_password", String(!!response.data.must_change_password));

    setRole(response.data.role);
    setIsAuthenticated(true);
    setMustChangePassword(!!response.data.must_change_password);

    return response.data.role;
  };

  const logout = async () => {
    const refreshToken = sessionStorage.getItem("refresh_token");

    try {
      if (refreshToken) {
        await api.post("/accounts/logout/", {
          refresh: refreshToken,
        });
      }
    } finally {
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
      sessionStorage.removeItem("role");
      sessionStorage.removeItem("must_change_password");

      setRole(null);
      setIsAuthenticated(false);
      setMustChangePassword(false);
    }
  };

  const logoutRef = useRef(logout);
  logoutRef.current = logout;
  useEffect(() => {
    if (!isAuthenticated) return;
    let timer = 0;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { void logoutRef.current(); }, 30 * 60 * 1000);
    };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "touchstart", "mousemove"];
    events.forEach(event => window.addEventListener(event, reset, { passive: true }));
    reset();
    return () => { window.clearTimeout(timer); events.forEach(event => window.removeEventListener(event, reset)); };
  }, [isAuthenticated]);

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, role, mustChangePassword, setPasswordChanged: () => { sessionStorage.removeItem("must_change_password"); setMustChangePassword(false); }, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
