import React from "react";
import { View, ImageBackground, Image, StyleSheet, ScrollView, TouchableOpacity } from "react-native";

export default function MapScreen() {
  return (
    <ImageBackground
      source={require("../../assets/images/background.jpg")}
      style={styles.background}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity style={[styles.iconContainer, { alignSelf: "flex-start" }]}>
          <Image source={require("../../assets/images/password.jpg")} style={styles.icon} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.iconContainer, { alignSelf: "flex-end" }]}>
          <Image source={require("../../assets/images/phishing.jpg")} style={styles.icon} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.iconContainer, { alignSelf: "flex-start" }]}>
          <Image source={require("../../assets/images/malware.jpg")} style={styles.icon} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.iconContainer, { alignSelf: "flex-end" }]}>
          <Image source={require("../../assets/images/firewall.jpg")} style={styles.icon} />
        </TouchableOpacity>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: "cover",
  },
  scroll: {
    paddingVertical: 80,
    alignItems: "center",
  },
  iconContainer: {
    paddingLeft: 10,
    paddingRight: 10,
    marginVertical: 20,
  },
  icon: {
    width: 300,
    height: 300,
  },
});
