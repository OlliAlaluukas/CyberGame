import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "expo-router";

export default function ProfileScreen() {

  const { user } = useAuth();
  const router = useRouter();

  console.log(user);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>

      
      <TouchableOpacity
        style={styles.testButton}
        onPress={() => router.push("/(private)/games/FirewallFortress")}
      >
        <Text style={styles.testButtonText}>Firewall Fortress test button</Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1628",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: "#FFD700",
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 30,
  },

  
  testButton: {
    backgroundColor: "#00d4ff",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  testButtonText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
  },
});
