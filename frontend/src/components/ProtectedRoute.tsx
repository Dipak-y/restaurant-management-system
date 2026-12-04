
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  allowedRoles: string[];
}

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const { isAuthenticated, role, mustChangePassword } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!role || !allowedRoles.includes(role.toUpperCase())) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (mustChangePassword && window.location.pathname !== "/change-password") return <Navigate to="/change-password" replace />;

  return <Outlet />;
}
