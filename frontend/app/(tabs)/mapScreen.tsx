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
// Firebase Storage now requires a paid plan, so for now all images
// are loaded directly from the project's assets folder.
const imageMap: { [key: string]: any } = {
  "password.png": require("../../assets/images/password.png"),
  "phishing.png": require("../../assets/images/phishing.png"),
  "malware.png": require("../../assets/images/malware.png"),
  "firewall.png": require("../../assets/images/firewall.png"),
};

export default function MapScreen() {
  const [areas, setAreas] = useState<Area[]>([]);
  
  // Example on how to use AuthContext
  const { user, reloadUser } = useAuth();
  console.log(user)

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


  // ProtectedRoute redirects to login if user is not logged in, remove <ProtectedRoute> and </ProtectedRoute> to allow access to mapScreen without logging in
  return (
  <ProtectedRoute>
    <View style={styles.container}>
      <Text style={styles.title}>CyberMap</Text>

      <ScrollView contentContainerStyle={{ height: 940 }}>
        <ImageBackground
          source={require("../../assets/images/background.jpg")}
          style={styles.background}
        >
          
          {processedAreas.map((area) => (
            <Pressable
              key={area.id}
              disabled={area.isLocked} //disable click if locked
              style={[styles.iconContainer, { top: area.y, left: area.x }]}
              onPress={() => router.push(`../games/memory/${area.id}`)}
            >
              <Image
                source={imageMap[area.image] || require("../../assets/images/password.png")} //default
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
    </View>
  </ProtectedRoute>   
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
