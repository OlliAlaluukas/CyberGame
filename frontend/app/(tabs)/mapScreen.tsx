import React from "react";
import { View, Text, ImageBackground, Image, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Pressable } from "react-native";


export default function MapScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>CyberMap</Text>

      <ScrollView contentContainerStyle={{ height: 940 }}>
        <ImageBackground
          source={require("../../assets/images/background.jpg")}
          style={styles.background}
        >
          <Pressable style={[styles.iconContainer, styles.icon1]}>
            <Image source={require("../../assets/images/password.png")} style={styles.icon} />
          </Pressable>

          <Pressable style={[styles.iconContainer, styles.icon2]}>
            <Image source={require("../../assets/images/phishing.png")} style={styles.icon} />
          </Pressable>

          <Pressable style={[styles.iconContainer, styles.icon3]}>
            <Image source={require("../../assets/images/malware.png")} style={styles.icon} />
          </Pressable>

          <Pressable style={[styles.iconContainer, styles.icon4]}>
            <Image source={require("../../assets/images/firewall.png")} style={styles.icon} />
          </Pressable>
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
  icon1: {
    top: 158,
    left: 274,
  },
  icon2: {
    top: 254,
    left: 127,
  },
  icon3: {
    top: 355,
    left: 260,
  },
  icon4: {
    top: 456,
    left: 124,
  },
});
