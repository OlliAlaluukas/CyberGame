import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

type AuthContextType = {
  user: string | null;
  idToken: string | null;
  login: (token: string, username: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  idToken: null,
  login: async () => {},
  logout: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<string | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const storedToken = await AsyncStorage.getItem("idToken");
      const storedUser = await AsyncStorage.getItem("user");
      if (storedToken) setIdToken(storedToken);
      if (storedUser) setUser(storedUser);
    })();
  }, []);

  const login = async (token: string, username: string) => {
    setIdToken(token);
    setUser(username);
    await AsyncStorage.setItem("idToken", token);
    await AsyncStorage.setItem("user", username);
  };

  const logout = async () => {
    setIdToken(null);
    setUser(null);
    await AsyncStorage.multiRemove(["idToken", "user"]);
  };

  return (
    <AuthContext.Provider value={{ user, idToken, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
