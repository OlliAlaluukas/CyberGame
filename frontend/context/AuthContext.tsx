import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../constants/backendUrl";


export type AreaProgress = {
  isUnlocked: boolean;
  gameCompleted: boolean;
  quizCompleted: boolean;
};


export type UserProgressMap = {
  [areaId: string]: AreaProgress;
};


export type AppUser = {
  uid: string;
  email: string;
  progressData: UserProgressMap; 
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
  loading: true,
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
        const headers = { 'Authorization': `Bearer ${token}` };

        // 1. User data
        const resUser = await fetch(`${API_URL}/progress/user`, { headers });
        if (!resUser.ok) {
            throw new Error(`Failed to fetch user data. Status: ${resUser.status}`);
        }
        const userData = await resUser.json(); 

        // 2. Progress data
        const resProgress = await fetch(`${API_URL}/progress/me`, { headers });
        if (!resProgress.ok) {
            throw new Error(`Failed to fetch user progress. Status: ${resProgress.status}`);
        }
        const progressMap = await resProgress.json(); 

        // 3. Combine to form AppUser
        const appUser: AppUser = {
            uid: userData.uid,
            email: userData.email,
            progressData: progressMap,
        };
        setUser(appUser);
        console.log("User data fetched successfully:", appUser);
        return true; 
    } catch (e) {
        console.error("fetchUserData error:", e);
        return false; 
    }
  };

  
  useEffect(() => {
    const loadStoredAuth = async () => {
      setLoading(true);

      try {
        const storedToken = await AsyncStorage.getItem("idToken");
        
        if (storedToken) {
          setIdToken(storedToken);
          const success = await fetchUserData(storedToken);
          
          if (!success) {
            await AsyncStorage.removeItem("idToken");
            await AsyncStorage.removeItem("uid");
            setIdToken(null);
            setUser(null);
          }
        }
      } catch (error) {
        console.error("Error loading auth state:", error);
      } finally {
        setLoading(false);
      }
    };
    loadStoredAuth();
  }, []);
  
 
  const login = async (token: string, uid: string) => {
    
    await AsyncStorage.setItem("idToken", token);
    await AsyncStorage.setItem("uid", uid);

    setIdToken(token);
    await fetchUserData(token);
  };


  const logout = async () => {
    setIdToken(null);
    setUser(null);
    await AsyncStorage.removeItem("idToken");
    await AsyncStorage.removeItem("uid");
  };

  const reloadUser = async () => {
    if (idToken) {
      await fetchUserData(idToken);
    }
  };

  return (
    <AuthContext.Provider value={{ user, idToken, loading, login, logout, reloadUser  }}>
      {children}
    </AuthContext.Provider>
  );
};



export const useAuth = () => useContext(AuthContext);