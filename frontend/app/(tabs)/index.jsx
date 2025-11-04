import { Link } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, View } from "react-native";
import { API_URL } from "../../constants/backendUrl";

export default function HomeScreen() {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("Fetching from:", API_URL + "/missions");
    fetch(`${API_URL}/missions`)
      .then((res) => res.json())
      .then((data) => setMissions(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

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
