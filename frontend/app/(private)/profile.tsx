import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useRouter, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/constants/backendUrl";

interface HighscoreEntry {
  areaId: string;
  score: number;
  timestamp: string;
  metricType: 'score' | 'time'; 
}

interface AreaDetails {
  name: string;
  gameType: string;
  image?: string;
  order?: number;
}

export default function ProfileScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [highscores, setHighscores] = useState<
    Array<HighscoreEntry & { areaDetails?: AreaDetails }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  
  // Fetch Function
  
  const fetchHighscores = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await AsyncStorage.getItem("idToken");
      if (!token) {
        setError("You must be logged in to view highscores.");
        return;
      }

      // 1. Fetch highscores
      const res = await fetch(`${API_URL}/highscore/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to fetch highscores");

      const hsData = await res.json();

      if (!hsData || !Array.isArray(hsData.highscores)) {
        throw new Error("Highscore data is invalid");
      }

      const highscoreList: HighscoreEntry[] = hsData.highscores;

      // 2. Add area info
      const enriched = await Promise.all(
        highscoreList.map(async (entry) => {
          try {
            const areaRes = await fetch(`${API_URL}/areas/${entry.areaId}`);
            const areaJson = await areaRes.json();

            return {
              ...entry,
              areaDetails: {
                name: areaJson.name ?? "Unknown Area",
                gameType: areaJson.gameType ?? "Unknown",
                image: areaJson.image,
                order: areaJson.order,
              },
            };
          } catch {
            return { ...entry, areaDetails: undefined };
          }
        })
      );

      setHighscores(enriched);
    } catch (err: any) {
      console.error("Failed to load highscores:", err);
      setError(err.message ?? "Failed loading highscores");
    } finally {
      setLoading(false);
    }
  }, []);

  
  // useFocusEffect → Refresh on screen focus
  useFocusEffect(
    useCallback(() => {
      fetchHighscores();
    }, [fetchHighscores])
  );
  

  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>

      <TouchableOpacity
        style={styles.testButton}
        onPress={() => router.push("/(private)/games/FirewallFortress")}
      >
        <Text style={styles.testButtonText}>Firewall Fortress test button</Text>
      </TouchableOpacity>

      {loading && (
        <ActivityIndicator size="large" color="#FFD700" style={{ marginTop: 20 }} />
      )}

      {error && <Text style={styles.errorText}>{error}</Text>}

      {!loading && !error && (
        <ScrollView style={styles.listContainer}>
          {highscores.length === 0 && (
            <Text style={styles.noScoresText}>No highscores yet.</Text>
          )}

          {highscores.map((entry, index) => (
            <View key={index} style={styles.scoreCard}>
              <Text style={styles.areaTitle}>
                {entry.areaDetails?.name ?? "Unknown Area"}
              </Text>

              <Text style={styles.label}>
                Game Type:{" "}
                <Text style={styles.value}>{entry.areaDetails?.gameType}</Text>
              </Text>

              <Text style={styles.label}>
                  High Score:{" "}
                  <Text style={styles.value}>
                      { entry.score}
                      {entry.metricType === 'time' ? ' seconds' : ''}
                  </Text>
              </Text>

              <Text style={styles.timestamp}>
                {new Date(entry.timestamp).toLocaleString()}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

// -----------------------------
// Styles
// -----------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1628",
    alignItems: "center",
    paddingTop: 80,
  },
  title: {
    color: "#FFD700",
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 20,
  },
  testButton: {
    backgroundColor: "#00d4ff",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 30,
  },
  testButtonText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
  },
  listContainer: {
    width: "90%",
    marginTop: 10,
  },
  scoreCard: {
    backgroundColor: "#1a2647",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderColor: "#00d4ff",
    borderWidth: 1,
  },
  areaTitle: {
    fontSize: 22,
    color: "#FFD700",
    fontWeight: "bold",
    marginBottom: 5,
  },
  label: {
    color: "#AAA",
    fontSize: 16,
  },
  value: {
    color: "#fff",
    fontWeight: "bold",
  },
  timestamp: {
    marginTop: 5,
    fontSize: 12,
    color: "#888",
  },
  errorText: {
    color: "#ff4d4d",
    fontSize: 16,
    marginTop: 10,
  },
  noScoresText: {
    color: "#aaa",
    fontSize: 16,
    marginTop: 20,
    textAlign: "center",
  },
});
