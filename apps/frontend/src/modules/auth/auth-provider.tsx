"use client";

import { createContext, useContext } from "react";
import { useMe } from "../../hooks/use-auth";
import type { User } from "./auth.service";

interface AuthContextValue {
  // undefined = query still loading | null = not logged in | User = authenticated
  user: User | null | undefined;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: undefined,
  isLoading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useMe();

  return (
    <AuthContext.Provider value={{ user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useCurrentUser() {
  return useContext(AuthContext);
}
