import { Link, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, View } from "react-native";
import { API_URL } from "../../constants/backendUrl";
import { useAuth } from "@/context/AuthContext";

export default function HomeScreen() {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { logout, user } = useAuth(); 
  const router = useRouter();

  useEffect(() => {
    fetch(`${API_URL}/missions`)
      .then((res) => res.json())
      .then((data) => setMissions(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace("/login"); // redirect to login after logout
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>Loading missions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CyberGame</Text>

      {/* ✅ Button that navigates to /login */}
      <Link href="/login" asChild>
        <Button title="Go to Login" color="#00d4ff" />
      </Link>


      {/* 🧱 Button to test Firewall Fortress */}
      <View style={styles.testButton}>
        <Link href="games/FirewallFortress" asChild>
          <Button title="Play Firewall Fortress 🔥" color="#4CAF50" />
        </Link>
      </View>

      <FlatList
        data={missions}
        keyExtractor={(item) => item.id?.toString() ?? Math.random().toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.missionTitle}>{item.title}</Text>
            <Text style={styles.missionDesc}>{item.description}</Text>
          </View>
        )}
      />

      
{/* ✅ Logout button at the bottom */}
      <View style={styles.logoutContainer}>
        <Button title="Logout" onPress={handleLogout} color="#ff5555" />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1628",
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0e1628",
  },
  loadingText: {
    color: "#fff",
    marginTop: 10,
  },
  title: {
    color: "#00d4ff",
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 10,
  },
  subtitle: {
    color: "#ccc",
    fontSize: 16,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#182847",
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
  },
  missionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  missionDesc: {
    color: "#ccc",
    marginTop: 5,
  },
});
