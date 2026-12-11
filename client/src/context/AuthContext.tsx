import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../services/authService';
import type { Owner, Restaurant } from '../types/dashboard';

interface AuthContextValue {
  owner: Owner | null;
  restaurant: Restaurant | null;
  restaurants: Restaurant[];
  loading: boolean;
  setSessionData: (owner: Owner, restaurant: Restaurant, restaurants?: Restaurant[]) => void;
  updateRestaurantState: (restaurant: Restaurant) => void;
  updateOwnerState: (owner: Owner) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [owner, setOwner] = useState<Owner | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await authService.getSession();
      setOwner(data.owner);
      setRestaurant(data.restaurant);
      setRestaurants(data.restaurants);
    } catch {
      setOwner(null);
      setRestaurant(null);
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const setSessionData = (
    nextOwner: Owner,
    nextRestaurant: Restaurant,
    nextRestaurants?: Restaurant[]
  ) => {
    setOwner(nextOwner);
    setRestaurant(nextRestaurant);
    setRestaurants(nextRestaurants ?? [nextRestaurant]);
  };

  const updateRestaurantState = (nextRestaurant: Restaurant) => {
    setRestaurant(nextRestaurant);
    setRestaurants((prev) =>
      prev.map((item) => (item.id === nextRestaurant.id ? nextRestaurant : item))
    );
  };

  const updateOwnerState = (nextOwner: Owner) => {
    setOwner(nextOwner);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setOwner(null);
      setRestaurant(null);
      setRestaurants([]);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        owner,
        restaurant,
        restaurants,
        loading,
        setSessionData,
        updateRestaurantState,
        updateOwnerState,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
