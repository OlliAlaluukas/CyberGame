import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../constants/backendUrl";

export type AppUser = {
  uid: string;
  email: string;
  unlockedAreas: { [key: string]: boolean };
};

type AuthContextType = {
  user: AppUser | null;
  idToken: string | null;
  loading: boolean; 
  login: (token: string, uid: string) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;  
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  idToken: null,
  loading: true, // Default value
  login: async () => {},
  logout: async () => {},
  reloadUser: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (token: string) => {
    try {
      const response = await fetch(`${API_URL}/progress/me`, { 
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error("Failed to fetch user data");
      }
      const userData: AppUser = await response.json();
      setUser(userData);
      return true;
    } catch (e) {
      console.error("fetchUserData error:", e);
      setUser(null);
      return false;
    }
  };

 // AuthContext.tsx

  useEffect(() => {
    const loadStoredAuth = async () => {
      setLoading(true); // 👈 1. Inizia il caricamento

      try {
        const storedToken = await AsyncStorage.getItem("idToken");
        // Se usi SecureStore, devi usare quello qui:
        // const storedToken = await SecureStore.getItemAsync("idToken"); 
        
        if (storedToken) {
          setIdToken(storedToken);
          const success = await fetchUserData(storedToken); 
          
          // Se il fetch fallisce, assumiamo che il token sia scaduto
          if (!success) {
             await AsyncStorage.removeItem("idToken");
             setIdToken(null);
             setUser(null);
          }
        }
      } catch (error) {
        console.error("Error loading auth state:", error);
      } finally {
        setLoading(false); // 👈 2. Finisce il caricamento (DEVE ESSERE QUI)
      }
    };
    loadStoredAuth();
  }, []);

  const login = async (token: string, uid: string) => {
    await AsyncStorage.setItem("idToken", token);
    setIdToken(token);
    await fetchUserData(token);
  };

  const logout = async () => {
    setIdToken(null);
    setUser(null);
    await AsyncStorage.removeItem("idToken");
  };

  const reloadUser = async () => {
    if (idToken) {
      await fetchUserData(idToken);
    }
  };

  return (
    <AuthContext.Provider value={{ user, idToken, loading, login, logout, reloadUser  }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
