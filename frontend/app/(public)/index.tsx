import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function InfoScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Info</Text>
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
    color: "#FFD700", // giallo
    fontSize: 32,
    fontWeight: "bold",
  },
});
