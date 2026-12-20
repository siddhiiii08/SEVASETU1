import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { usePortal } from "../context/PortalContext";
import { UserRole } from "../types/models";

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "Beneficiary":
      return "/beneficiary/dashboard";
    case "Donor":
      return "/donor/dashboard";
    case "Volunteer":
      return "/volunteer/dashboard";
    case "Administrator":
      return "/admin/dashboard";
    default:
      return "/";
  }
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { currentUser } = usePortal();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <Navigate to={getDashboardPathForRole(currentUser.role)} replace />;
  }

  return <>{children}</>;
};
