import React from "react";
import { View, Text, ImageBackground, Image, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from "react-native";


export default function MapScreen() {
  return (
    <View style={styles.container}>
      {/* Titolo fisso */}
      <Text style={styles.title}>CyberMap</Text>

      {/* Mappa scrollabile */}
      <ScrollView contentContainerStyle={{ height: 850 }}>
        <ImageBackground
          source={require("../../assets/images/background.jpg")}
          style={styles.background}
        >
          {/* Icone posizionate manualmente */}
          <TouchableOpacity style={[styles.iconContainer, styles.icon1]}>
            <Image source={require("../../assets/images/password.png")} style={styles.icon} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.iconContainer, styles.icon2]}>
            <Image source={require("../../assets/images/phishing.png")} style={styles.icon} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.iconContainer, styles.icon3]}>
            <Image source={require("../../assets/images/malware.png")} style={styles.icon} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.iconContainer, styles.icon4]}>
            <Image source={require("../../assets/images/firewall.png")} style={styles.icon} />
          </TouchableOpacity>
        </ImageBackground>
      </ScrollView>
    </View>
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
    zIndex: 10, // ✅ resta sopra tutto
    fontSize: 36,
    fontWeight: "bold",
    color: "#FFD700",
    textAlign: "center",
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },
  background: {
    width: "100%",
    height: 850,
  },
  iconContainer: {
    position: "absolute",
  },
  icon: {
    width: 100,
    height: 100,
  },
  // 📍 Posizioni relative alla mappa
  icon1: {
    top: 135,
    right: 65,
  },
  icon2: {
    top: 222,
    left: 91,
  },
  icon3: {
    top: 312,
    right: 78,
  },
  icon4: {
    top: 404,
    left: 89,
  },
});
