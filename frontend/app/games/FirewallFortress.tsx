import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import { GameEngine } from "react-native-game-engine";
import Animated, { FadeIn, FadeOut, Layout } from "react-native-reanimated";
import { useKeepAwake } from "expo-keep-awake";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

interface Packet {
  id: number;
  x: number;
  y: number;
  speed: number;
}

const EDUCATIONAL_MESSAGES = [
  "🧱 Firewalls inspect data packets and block threats!",
  "🚫 You stopped a SQL Injection attempt!",
  "🦠 Malware packets can sneak through open ports.",
  "⚙️ Keep your software updated to strengthen your firewall.",
  "🔒 Encryption helps protect your data in transit.",
  "🕵️‍♂️ Phishing attempts often look harmless — stay alert!",
  "💡 Firewalls are your first line of defense in network security.",
];

export default function FirewallFortress() {
  useKeepAwake();
  const engine = useRef<GameEngine | null>(null);
  const [packets, setPackets] = useState<Packet[]>([]);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const spawnPacket = () => {
    const id = Date.now();
    const x = Math.random() * (SCREEN_W - 50);
    const speed = 2 + Math.random() * 2;
    setPackets((prev) => [...prev, { id, x, y: 0, speed }]);
  };

  
  const updateHandler = (entities: any, { time }: any) => {
    const dt = (time?.delta ?? 16) / 16; // normalize delta

    setPackets((prev) =>
      prev
        .map((p) => ({ ...p, y: p.y + p.speed * dt }))
        .filter((p) => p.y < SCREEN_H - 120)
    );

    if (Math.random() < 0.02) spawnPacket(); // random spawn
    return entities; // always return entities
  };

  const handleTap = (id: number) => {
    setPackets((prev) => prev.filter((p) => p.id !== id));
    setScore((s) => s + 1);

    const randomMessage =
      EDUCATIONAL_MESSAGES[Math.floor(Math.random() * EDUCATIONAL_MESSAGES.length)];
    setMessage(randomMessage);
    setTimeout(() => setMessage(null), 2000);
  };

  return (
    <ImageBackground
      source={require("../../assets/images/firewall.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.overlay}>
        <GameEngine
          ref={engine}
          style={styles.gameContainer}
          systems={[updateHandler]} 
          entities={{}} 
        >
          {packets.map((packet) => (
            <TouchableOpacity
              key={packet.id}
              style={[styles.packet, { left: packet.x, top: packet.y }]}
              onPress={() => handleTap(packet.id)}
            >
              <Text style={styles.packetText}>💀</Text>
            </TouchableOpacity>
          ))}
        </GameEngine>

        <Text style={styles.score}>🔥 Score: {score}</Text>

        {message && (
          <Animated.View
            entering={FadeIn.duration(400)}
            exiting={FadeOut.duration(500)}
            layout={Layout.springify()}
            style={styles.messagePopup}
          >
            <Text style={styles.messageText}>{message}</Text>
          </Animated.View>
        )}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    justifyContent: "center",
  },
  gameContainer: {
    flex: 1,
  },
  packet: {
    position: "absolute",
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  packetText: {
    fontSize: 32,
  },
  score: {
    position: "absolute",
    top: 40,
    left: 20,
    color: "#00d4ff",
    fontSize: 20,
    fontWeight: "bold",
  },
  messagePopup: {
    position: "absolute",
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 15,
    borderRadius: 12,
  },
  messageText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
    lineHeight: 22,
  },
});
