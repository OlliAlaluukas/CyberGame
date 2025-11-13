import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../constants/backendUrl";

export type AppUser = {
  uid: string;
  email: string;
  unlockedAreas?: { [key: string]: boolean };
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
      const response = await fetch(`${API_URL}/progress/me/`, { 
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
      // L'utente è loggato ma non possiamo caricare i dati
      // Potrebbe essere un errore 404 se il doc non è stato creato
      setUser(null);
      return false;
    }
  };

  useEffect(() => {
    const loadStoredAuth = async () => {
      setLoading(true);
      const storedToken = await AsyncStorage.getItem("idToken");
      if (storedToken) {
        setIdToken(storedToken);
        await fetchUserData(storedToken); // Carica i dati usando il token
      }
      setLoading(false);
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
