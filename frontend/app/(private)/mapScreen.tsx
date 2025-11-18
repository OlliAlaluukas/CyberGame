import React, { useEffect, useState, useCallback, useMemo } from "react";
import { View, Text, ImageBackground, Image, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { API_URL } from "../../constants/backendUrl";
import { useAuth } from "@/context/AuthContext";
import { useFocusEffect } from "@react-navigation/native";
import ProtectedRoute from "@/components/ProtectedRoute";
import { router } from "expo-router";

type Area = {
  id: string;
  name: string;
  image: string;
  x: number;
  y: number;
};

// Local image map used instead of remote URLs from Firebase Storage.
const imageMap: { [key: string]: any } = {
  "password.png": require("../../assets/images/password.png"),
  "phishing.png": require("../../assets/images/phishing.png"),
  "malware.png": require("../../assets/images/malware.png"),
  "firewall.png": require("../../assets/images/firewall.png"),
};

export default function MapScreen() {
  const [areas, setAreas] = useState<Area[]>([]);
  
  const { user, reloadUser, logout } = useAuth(); 

  const fetchAreasAndUser = async () => {
    try {
      const userReloadPromise = reloadUser();
      const areasPromise = fetch(`${API_URL}/areas/`).then(res => {
        if (!res.ok) throw new Error("Failed to fetch areas");
        return res.json();
      });

      const [_, areasData] = await Promise.all([
        userReloadPromise, 
        areasPromise
      ]);
      
      setAreas(areasData);
    } catch (err) {
      console.error("Error fetching areas:", err);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAreasAndUser();
    }, [])
  );

  const processedAreas = useMemo(() => {
    const unlockedMap = user?.unlockedAreas || {};
    return areas.map(area => {
      const isUnlocked = unlockedMap[area.id] === true;
      return {
        ...area,
        isLocked: !isUnlocked
      };
    });
  }, [areas, user]);

  const handleLogout = () => {
    logout(); 
  };


  return (
  <ProtectedRoute>
    {/* ⚠️ Nota: Il container principale deve avere flex: 1 per permettere il posizionamento assoluto */}
    <View style={styles.container}> 
      
      <Text style={styles.title}>CyberMap</Text>

      {/* Lo ScrollView occupa il restante spazio per la mappa */}
      <ScrollView contentContainerStyle={{ height: 940 }}>
        <ImageBackground
          source={require("../../assets/images/background.jpg")}
          style={styles.background}
        >
          
          {processedAreas.map((area) => (
            <Pressable
              key={area.id}
              disabled={area.isLocked}
              style={[styles.iconContainer, { top: area.y, left: area.x }]}
              // Assicurati di usare il percorso corretto ('../games' o '/_games')
              onPress={() => router.push(`../games/memory/${area.id}`)} 
            >
              <Image
                source={imageMap[area.image] || require("../../assets/images/password.png")}
                style={styles.icon}
              />
              {area.isLocked && (
                <Image
                  source={require("../../assets/images/lock.png")}
                  style={styles.lockIcon}
                />
              )}
            </Pressable>
          ))}

        </ImageBackground>
      </ScrollView>
      
      {/* 🚀 BOTTONE LOGOUT POSIZIONATO IN BASSO */}
      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </Pressable>

    </View>
  </ProtectedRoute>  
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Essenziale per il posizionamento assoluto del bottone
    position: 'relative', // Opzionale, ma aiuta a definire il contesto
  },
  title: {
    position: "absolute",
    top: 60,
    alignSelf: "center",
    zIndex: 10, 
    fontSize: 36,
    fontWeight: "bold",
    color: "#FFD700",
    textAlign: "center",
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },
  // STILI DEL BOTTONE LOGOUT (Posizionato in basso)
  logoutButton: {
    position: 'absolute',
    bottom: 40, // Distanza dal fondo
    alignSelf: 'center', // Centra orizzontalmente
    zIndex: 10,
    backgroundColor: 'rgba(255, 0, 0, 0.7)',
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  logoutButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
  // STILI ESISTENTI
  background: {
    width: "110%",
    height: 940,
    marginLeft: -60,
  },
  iconContainer: {
    position: "absolute",
  },
  icon: {
    width: 100,
    height: 100,
  },
  lockIcon: {
    position: "absolute",
    width: 100,
    height: 100,
  },
});