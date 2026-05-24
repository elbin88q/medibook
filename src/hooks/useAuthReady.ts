import { useAuth } from "../context/AuthContext";

/** True when initial session check finished and user is signed in. */
export function useAuthReady(): boolean {
  const { loading, user } = useAuth();
  return !loading && !!user;
}
