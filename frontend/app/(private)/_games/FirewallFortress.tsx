import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import { GameEngine } from "react-native-game-engine";
import Animated, {
  FadeIn,
  FadeOut,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { Audio } from "expo-av";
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
  const [lives, setLives] = useState(5);
  const [gameOver, setGameOver] = useState(false);

  /** 🔊 Sound objects */
  const tapSound = useRef<Audio.Sound | null>(null);
  const damageSound = useRef<Audio.Sound | null>(null);

  /** 🔥 Firewall flash animation */
  const flash = useSharedValue(0);

  const firewallAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor:
      flash.value === 1 ? "rgba(255,0,0,0.35)" : "rgba(0,0,0,0.35)",
  }));

  /** Load sounds when component mounts */
  useEffect(() => {
    const loadSounds = async () => {
      tapSound.current = new Audio.Sound();
      damageSound.current = new Audio.Sound();

      await tapSound.current.loadAsync(
        require("../../../assets/sounds/tap.wav")
      );
      await damageSound.current.loadAsync(
        require("../../../assets/sounds/damage.wav")
      );
    };

    loadSounds();

    return () => {
      tapSound.current?.unloadAsync();
      damageSound.current?.unloadAsync();
    };
  }, []);

  const playTapSound = async () => {
    try {
      await tapSound.current?.replayAsync();
    } catch {}
  };

  const playDamageSound = async () => {
    try {
      await damageSound.current?.replayAsync();
    } catch {}
  };

  /** Flash firewall red */
  const triggerFirewallFlash = () => {
    flash.value = 1;
    flash.value = withTiming(0, { duration: 200 });
  };

  const spawnPacket = () => {
    if (gameOver) return;

    const id = Date.now();
    const x = Math.random() * (SCREEN_W - 50);
    const speed = 2 + Math.random() * 2;

    setPackets((prev) => [...prev, { id, x, y: 0, speed }]);
  };

  const updateHandler = (entities: any, { time }: any) => {
    const dt = (time?.delta ?? 16) / 16;

    setPackets((prev) => {
      const updated = prev.map((p) => ({
        ...p,
        y: p.y + p.speed * dt,
      }));

      const safePackets: Packet[] = [];

      updated.forEach((p) => {
        if (p.y >= SCREEN_H - 120) {
          // PACKET HIT FIREWALL → LOSE HEART + PLAY SOUND + FLASH
          playDamageSound();
          triggerFirewallFlash();

          setLives((life) => {
            const newLife = life - 1;
            if (newLife <= 0) setGameOver(true);
            return newLife;
          });
        } else {
          safePackets.push(p);
        }
      });

      return safePackets;
    });

    // Random spawn
    if (!gameOver && Math.random() < 0.02) spawnPacket();

    return entities;
  };

  /** TAP BLOCK */
  const handleTap = (id: number) => {
    playTapSound();

    setPackets((prev) => prev.filter((p) => p.id !== id));

    setScore((s) => {
      const newScore = s + 1;
      if (newScore >= 100) {
        setGameOver(true);
      }
      return newScore;
    });

    const randomMessage =
      EDUCATIONAL_MESSAGES[
        Math.floor(Math.random() * EDUCATIONAL_MESSAGES.length)
      ];

    setMessage(randomMessage);
    setTimeout(() => setMessage(null), 2000);
  };

  return (
    <ImageBackground
      source={require("../../../assets/images/firewall.png")}
      style={styles.background}
      resizeMode="cover"
    >
      {/* 🔥 Animated firewall overlay */}
      <Animated.View style={[styles.overlay, firewallAnimatedStyle]}>
        {/* Hearts */}
        <Text style={styles.hearts}>
          {Array.from({ length: lives })
            .map(() => "❤️")
            .join(" ")}
        </Text>

        {/* Score */}
        <Text style={styles.score}>🔥 Score: {score}</Text>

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

        {/* Educational message */}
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

        {/* GAME OVER SCREEN */}
        {gameOver && (
          <View style={styles.gameOverContainer}>
            <Text style={styles.gameOverTitle}>
              {lives <= 0 ? "💥 GAME OVER 💥" : "🎉 YOU WIN! 🎉"}
            </Text>

            <Text style={styles.gameOverScore}>Final Score: {score}</Text>

            <TouchableOpacity
              style={styles.restartButton}
              onPress={() => {
                setScore(0);
                setLives(5);
                setPackets([]);
                setGameOver(false);
              }}
            >
              <Text style={styles.restartText}>Restart</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  overlay: {
    flex: 1,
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
  packetText: { fontSize: 32 },
  score: {
    position: "absolute",
    top: 40,
    left: 20,
    color: "#00d4ff",
    fontSize: 20,
    fontWeight: "bold",
  },
  hearts: {
    position: "absolute",
    top: 40,
    right: 20,
    color: "white",
    fontSize: 26,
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
  gameOverContainer: {
    position: "absolute",
    top: SCREEN_H / 2 - 120,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.85)",
    padding: 25,
    borderRadius: 16,
    alignItems: "center",
  },
  gameOverTitle: {
    color: "#ff4444",
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
  },
  gameOverScore: {
    color: "white",
    fontSize: 20,
    marginBottom: 20,
  },
  restartButton: {
    backgroundColor: "#00d4ff",
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  restartText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
  },
});
