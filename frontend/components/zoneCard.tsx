import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image, ImageSourcePropType } from "react-native";

interface ZoneCardProps {
  title: string;
  description: string;
  emoji: string;
  image?: ImageSourcePropType;
  onPress: () => void;
}

export default function ZoneCard({ title, description, emoji, image, onPress }: ZoneCardProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      {image && <Image source={image} style={styles.icon} />}
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(20, 30, 60, 0.8)",
    borderRadius: 15,
    padding: 20,
    marginBottom: 25,
    alignItems: "center",
    shadowColor: "#00d4ff",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
  },
  emoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    color: "#fff",
    fontWeight: "bold",
    marginBottom: 6,
  },
  description: {
    color: "#ccc",
    textAlign: "center",
  },
  icon: {
    width: 80,
    height: 80,
    marginBottom: 8,
    resizeMode: "contain",
  },
});
