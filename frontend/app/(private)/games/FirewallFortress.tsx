import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ImageBackground,
  Image,
} from "react-native";
import { GameEngine } from "react-native-game-engine";
import Animated, {
  FadeIn,
  FadeOut,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
} from "react-native-reanimated";
import { useAudioPlayer } from "expo-audio";
import { useKeepAwake } from "expo-keep-awake";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

// ---------------------------
// TYPES
// ---------------------------
interface Packet {
  id: number;
  x: number;
  y: number;
  speed: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

// ---------------------------
// EDUCATIONAL MESSAGES
// ---------------------------
const EDUCATIONAL_MESSAGES = [
  "🧱 Firewalls inspect packets and block threats!",
  "🚫 You stopped a SQL Injection attempt!",
  "🦠 Malware can sneak through open ports.",
  "⚙️ Keep your software updated!",
  "🔒 Encryption protects data in transit.",
  "🕵️‍♂️ Phishing attempts can look harmless!",
  "💡 Firewalls are your first line of defense!",
];

export default function FirewallFortress() {
  useKeepAwake();
  const engine = useRef<GameEngine | null>(null);

  // ---------------------------
  // GAME STATE
  // ---------------------------
  const [packets, setPackets] = useState<Packet[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [lives, setLives] = useState(5);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);

  // Damage effect flag
  const [damageEventFlag, setDamageEventFlag] = useState(false);

  // ---------------------------
  // AUDIO
  // ---------------------------
  const tapPlayer = useAudioPlayer(require("../../../assets/sounds/tap.wav"));
  const damagePlayer = useAudioPlayer(
    require("../../../assets/sounds/damage.wav")
  );

  // ---------------------------
  // ANIMATIONS (FLASH + SHAKE)
  // ---------------------------
  const flash = useSharedValue(0);
  const shake = useSharedValue(0);

  const flashStyle = useAnimatedStyle(() => ({
    backgroundColor: `rgba(255,0,0,${flash.value})`,
  }));

  const firewallShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  //  RUN DAMAGE EFFECT AFTER RENDER (prevents Reanimated warning)
  useEffect(() => {
    if (!damageEventFlag) return;

    // Flash
    flash.value = 0.6;
    flash.value = withTiming(0, { duration: 250 });

    // Shake
    shake.value = withSequence(
      withTiming(-12, { duration: 60 }),
      withTiming(12, { duration: 60 }),
      withTiming(-6, { duration: 40 }),
      withTiming(0, { duration: 50 })
    );

    setDamageEventFlag(false);
  }, [damageEventFlag]);

  // ---------------------------
  // PARTICLES
  // ---------------------------
  const spawnParticles = (x: number, y: number) => {
    const arr: Particle[] = [];

    for (let i = 0; i < 12; i++) {
      arr.push({
        id: Date.now() + i,
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 20,
      });
    }

    setParticles((prev) => [...prev, ...arr]);
  };

  // ---------------------------
  // SPAWN PACKETS
  // ---------------------------
  const spawnPacket = () => {
    if (gameOver || gameWon) return;

    const id = Date.now();
    const x = Math.random() * (SCREEN_W - 60);
    const speed = 2 + Math.random() * 2;

    setPackets((prev) => [...prev, { id, x, y: 0, speed }]);
  };

  // ---------------------------
  // GAME LOOP 
  // ---------------------------
  const updateHandler = (_entities: any, { time }: any) => {
    const dt = (time?.delta ?? 16) / 16;

    // PACKET MOVEMENT
    setPackets((prev) => {
      const updated = prev.map((p) => ({ ...p, y: p.y + p.speed * dt }));

      const survivors: Packet[] = [];

      updated.forEach((p) => {
        if (p.y >= SCREEN_H - 140) {
          // Play sound
          damagePlayer.seekTo(0);
          damagePlayer.play();

          //  Set flag instead of triggering animations
          setDamageEventFlag(true);

          // Lose life
          setLives((life) => {
            const newLife = life - 1;
            if (newLife <= 0) setGameOver(true);
            return newLife;
          });
        } else {
          survivors.push(p);
        }
      });

      return survivors;
    });

    // WIN CONDITION
    if (!gameWon && score >= 100) setGameWon(true);

    // RANDOM PACKET SPAWN
    if (!gameOver && !gameWon && Math.random() < 0.02) spawnPacket();

    // PARTICLES UPDATE
    setParticles((prev) =>
      prev
        .map((p) => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          life: p.life - 1,
        }))
        .filter((p) => p.life > 0)
    );

    return _entities;
  };

  // ---------------------------
  // TAP TO DESTROY PACKET
  // ---------------------------
  const handleTap = (id: number, x: number, y: number) => {
    setPackets((prev) => prev.filter((p) => p.id !== id));
    setScore((s) => s + 1);

    tapPlayer.seekTo(0);
    tapPlayer.play();

    spawnParticles(x, y);

    const msg =
      EDUCATIONAL_MESSAGES[
        Math.floor(Math.random() * EDUCATIONAL_MESSAGES.length)
      ];
    setMessage(msg);

    setTimeout(() => setMessage(null), 1500);
  };

  // ---------------------------
  // RENDER
  // ---------------------------
  return (
    <ImageBackground
      source={require("../../../assets/images/firewall.png")}
      style={styles.background}
    >
      {/* DAMAGE FLASH */}
      <Animated.View
        style={[styles.flashOverlay, flashStyle]}
        pointerEvents="none"
      />

      <View style={styles.overlay}>
        {/* Hearts */}
        <Text style={styles.hearts}>
          {Array.from({ length: lives }).map(() => "❤️").join(" ")}
        </Text>

        {/* Score */}
        <Text style={styles.score}>🔥 Score: {score}</Text>

        {/* FIREWALL SPRITE WITH SHAKE */}
        <Animated.View
          style={[styles.firewallSpriteContainer, firewallShakeStyle]}
        >
          <Image
            source={require("../../../assets/images/firewallSprite.png")}
            style={styles.firewallSprite}
          />
        </Animated.View>

        <GameEngine
          ref={engine}
          systems={[updateHandler]}
          entities={{}}
          style={styles.gameContainer}
        >
          {/* PACKETS */}
          {packets.map((packet) => (
            <TouchableOpacity
              key={packet.id}
              style={[styles.packet, { left: packet.x, top: packet.y }]}
              onPress={() => handleTap(packet.id, packet.x, packet.y)}
            >
              <Text style={styles.packetText}>💀</Text>
            </TouchableOpacity>
          ))}

          {/* PARTICLES */}
          {particles.map((p) => (
            <View
              key={p.id}
              style={[
                styles.particle,
                { left: p.x, top: p.y, opacity: p.life / 20 },
              ]}
            />
          ))}
        </GameEngine>

        {/* POPUP MESSAGE */}
        {message && (
          <Animated.View
            entering={FadeIn.duration(300)}
            exiting={FadeOut.duration(400)}
            style={styles.messagePopup}
          >
            <Text style={styles.messageText}>{message}</Text>
          </Animated.View>
        )}

        {/* GAME OVER */}
        {gameOver && (
          <View style={styles.centerPopup}>
            <Text style={styles.gameOverTitle}>💥 GAME OVER 💥</Text>
            <Text style={styles.gameOverScore}>Final Score: {score}</Text>

            <TouchableOpacity
              style={styles.restartButton}
              onPress={() => {
                setScore(0);
                setLives(5);
                setPackets([]);
                setParticles([]);
                setGameOver(false);
                setGameWon(false);
              }}
            >
              <Text style={styles.restartText}>Restart</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* YOU WIN */}
        {gameWon && (
          <View style={styles.centerPopup}>
            <Text style={styles.gameOverTitle}>🏆 YOU WIN! 🏆</Text>
            <Text style={styles.gameOverScore}>Score: {score}</Text>

            <TouchableOpacity
              style={styles.restartButton}
              onPress={() => {
                setScore(0);
                setLives(5);
                setPackets([]);
                setParticles([]);
                setGameOver(false);
                setGameWon(false);
              }}
            >
              <Text style={styles.restartText}>Play Again</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ImageBackground>
  );
}

// ---------------------------
// STYLES
// ---------------------------
const styles = StyleSheet.create({
  background: { flex: 1 },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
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

  particle: {
    position: "absolute",
    width: 6,
    height: 6,
    backgroundColor: "#ffdd33",
    borderRadius: 3,
  },

  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
  },

  score: {
    position: "absolute",
    top: 40,
    left: 20,
    fontSize: 20,
    color: "#00d4ff",
    fontWeight: "bold",
  },

  hearts: {
    position: "absolute",
    top: 40,
    right: 20,
    fontSize: 26,
    color: "white",
  },

  messagePopup: {
    position: "absolute",
    bottom: 100,
    left: 20,
    right: 20,
    padding: 15,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.75)",
  },

  messageText: {
    color: "white",
    textAlign: "center",
    fontSize: 16,
  },

  firewallSpriteContainer: {
    position: "absolute",
    bottom: 0,
    left: SCREEN_W / 2 - 80,
  },

  firewallSprite: {
    width: 160,
    height: 120,
    resizeMode: "contain",
  },

  centerPopup: {
    position: "absolute",
    top: SCREEN_H / 2 - 140,
    left: 20,
    right: 20,
    padding: 25,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.85)",
    alignItems: "center",
  },

  gameOverTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#ff4444",
    marginBottom: 12,
  },

  gameOverScore: {
    fontSize: 20,
    color: "white",
    marginBottom: 20,
  },

  restartButton: {
    backgroundColor: "#00d4ff",
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 12,
  },

  restartText: {
    fontSize: 18,
    color: "black",
    fontWeight: "bold",
  },
});
