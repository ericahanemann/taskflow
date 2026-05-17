"use client";

import { createContext, useContext } from "react";
import { useMe } from "../../hooks/use-auth";
import type { User } from "./auth.service";

/**
 * @type AuthContextValue
 * @description Provides user authentication state to React Context.
 * - undefined = still loading | null = not authenticated | User = authenticated
 */
interface AuthContextValue {
  // undefined = query still loading | null = not logged in | User = authenticated
  user: User | null | undefined;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: undefined,
  isLoading: true,
});

/**
 * @component AuthProvider
 * @description Wraps app with authentication context. Manages user session state via useMe hook.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useMe();

  return (
    <AuthContext.Provider value={{ user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * @hook useCurrentUser
 * @description Returns current authenticated user and loading state from auth context.
 */
export function useCurrentUser() {
  return useContext(AuthContext);
}
