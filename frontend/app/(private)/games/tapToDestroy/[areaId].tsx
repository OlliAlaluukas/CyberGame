import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ImageBackground,
  Image,
  AppState,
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
import { BlurView } from "expo-blur";
import { useAudioPlayer } from "expo-audio";
import { useKeepAwake } from "expo-keep-awake";
import { useLocalSearchParams, router } from "expo-router";
import { API_URL } from "@/constants/backendUrl";
import { useAuth } from "@/context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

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

export default function TapToDestroy() {
  useKeepAwake();
  const engine = useRef<GameEngine | null>(null);
  const { areaId } = useLocalSearchParams();
  const { user, reloadUser } = useAuth();

  const [packets, setPackets] = useState<Packet[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [lives, setLives] = useState(5);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);

  const [paused, setPaused] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const [areaName, setAreaName] = useState<string>("Firewall Fortress");
  const [educationalMessages, setEducationalMessages] = useState<string[]>([]);

  const [damageEventFlag, setDamageEventFlag] = useState(false);

  const tapPlayer = useAudioPlayer(require("@/assets/sounds/tap.wav"));
  const damagePlayer = useAudioPlayer(require("@/assets/sounds/damage.wav"));

  const flash = useSharedValue(0);
  const shake = useSharedValue(0);

  const flashStyle = useAnimatedStyle(() => ({
    backgroundColor: `rgba(255,0,0,${flash.value})`,
  }));

  const firewallShakeStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: shake.value }],
    };
  });


  // ------------------------
  // PAUSE GAME MANUALLY
  // ------------------------
  const pauseGame = () => {
    setPaused(true);
  };

  const resumeGame = () => {
    setCountdown(3);
  };
  
  // ------------------------
  // Auto-pause if app minimizes or locks
  // ------------------------
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (!gameOver && !gameWon && state !== "active") {
        pauseGame();
      }
    });
    return () => sub.remove();
  }, [gameOver, gameWon]);


  // ------------------------
  // // Auto-pause if navigating away
  // ------------------------
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        if (!gameOver && !gameWon) {
          pauseGame();
        }
      };
    }, [gameOver, gameWon])
  );

  useEffect(() => {
    if (gameOver || gameWon) {
      setPaused(false);      // <-- force unpause
      setCountdown(null);    // <-- ensure no countdown shows
    }
  }, [gameOver, gameWon]);


  // ------------------------
  // COUNTDOWN
  // ------------------------
  useEffect(() => {
    if (countdown === null) return;

    if (countdown === 0) {
      const goDelay = setTimeout(() => {
        setCountdown(null); // hide countdown
        setPaused(false);   // unpause game
      }, 800);              // GO stays on screen for 0.8s

      return () => clearTimeout(goDelay);
    }

    const timer = setTimeout(() => {
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  // Prevent gameplay when paused
  const canRunGameplay = !paused;

  // ---------------------------
  // FETCH AREA + MESSAGES
  // ---------------------------
  useEffect(() => {
    async function fetchAreaAndMessages() {
      try {
        if (!areaId) return;

        const res = await fetch(`${API_URL}/areas/${areaId}`);
        const area = await res.json();
        setAreaName(area.name);

        const resMessages = await fetch(
          `${API_URL}/areas/${areaId}/educational-messages`
        );
        if (!resMessages.ok) throw new Error("Failed to fetch educational messages");
        const educationalMessageObjects: { areaId: string; text: string }[] =
          await resMessages.json();

        setEducationalMessages(educationalMessageObjects.map((m) => m.text));
      } catch (err) {
        console.error(err);
      }
    }
    fetchAreaAndMessages();
  }, [areaId]);

  // ------------------------------------
  // DAMAGE ANIMATION FLAG HANDLER
  // ------------------------------------
  useEffect(() => {
    if (!damageEventFlag) return;

    flash.value = withTiming(0.6, { duration: 40 }, () => {
      flash.value = withTiming(0, { duration: 250 });
    });

    shake.value = withSequence(
      withTiming(-12, { duration: 60 }),
      withTiming(12, { duration: 60 }),
      withTiming(-6, { duration: 40 }),
      withTiming(0, { duration: 50 })
    );

    setDamageEventFlag(false);
  }, [damageEventFlag]);

  // ---------------------------
  // COMPLETE GAME
  // ---------------------------
  const handleGameComplete = useCallback(async () => {
    if (!user || !areaId) return;

    try {
      const token = await AsyncStorage.getItem("idToken");

      const completeRes = await fetch(
        `${API_URL}/progress/${areaId}/complete-game`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const result = await completeRes.json();
      reloadUser();

      Alert.alert("Congratulations!", `You completed ${areaName}.`, [
        {
          text: "OK",
          onPress: () => {
            setScore(0);
            setLives(5);
            setPackets([]);
            setParticles([]);
            setGameOver(false);
            setGameWon(false);

            if (result.unlocked_next_area) {
              Alert.alert("Area unlocked!", "Next area unlocked!");
              router.replace("/mapScreen");
            } else {
              Alert.alert("Quiz Required", "You need to complete the quiz.");
              router.replace(`/areas/${areaId}`);
            }
          },
        },
      ]);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Unable to complete game.");
    }
  }, [user, areaId, areaName]);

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
  // PACKET SPAWN
  // ---------------------------
  const spawnPacket = () => {
    if (!canRunGameplay) return;

    const id = Date.now();
    const x = Math.random() * (SCREEN_W - 60);
    const speed = 2 + Math.random() * 2;
    setPackets((prev) => [...prev, { id, x, y: 0, speed }]);
  };

  // ---------------------------
  // GAME LOOP
  // ---------------------------
  const updateHandler = (_entities: any, { time }: any) => {
    if (paused) return _entities;
    if (gameOver || gameWon) return _entities;

    const dt = (time?.delta ?? 16) / 16;

    // PACKETS MOVE
    setPackets((prev) => {
      const updated = prev.map((p) => ({ ...p, y: p.y + p.speed * dt }));
      const survivors: Packet[] = [];

      updated.forEach((p) => {
        if (p.y >= SCREEN_H - 140) {
          damagePlayer.seekTo(0);
          damagePlayer.play();
          setDamageEventFlag(true);

          setLives((life) => {
            const newLife = life - 1;
            if (newLife <= 0) {
              saveHighscore();
              setGameOver(true);
              setPackets([]);
              setParticles([]);
            }
            return newLife;
          });
        } else {
          survivors.push(p);
        }
      });

      return survivors;
    });

    // WIN CONDITION
    if (!gameWon && score >= 100) {
      saveHighscore();
      setGameWon(true);
      setPackets([]);
      setParticles([]);
    }

    if (Math.random() < 0.02) spawnPacket();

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

  // SAVE HIGHSCORE
  const saveHighscore = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("idToken");
      if (!token) {
        console.warn("No auth token found");
        return;
      }

      const res = await fetch(`${API_URL}/highscore/submit`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ areaId, score, metricType: "score"  }),
      });

      if (!res.ok) {
        const errMsg = await res.text();
        console.error("Highscore submission error:", errMsg);
        return;
      }

      console.log("Highscore submitted!");
    } catch (err) {
      console.error("Failed to submit highscore:", err);
    }
  }, [score, areaId]);

  // ---------------------------
  // TAP PACKET
  // ---------------------------
  const handleTap = (id: number, x: number, y: number) => {
    if (!canRunGameplay) return;

    setPackets((prev) => prev.filter((p) => p.id !== id));
    setScore((s) => s + 1);

    tapPlayer.seekTo(0);
    tapPlayer.play();

    spawnParticles(x, y);

    const msg =
      educationalMessages[
        Math.floor(Math.random() * educationalMessages.length)
      ];
    setMessage(msg);

    setTimeout(() => setMessage(null), 1500);
  };

  // ---------------------------
  // RENDER
  // ---------------------------
  return (
    <ImageBackground
      source={require("@/assets/images/blue-background.jpg")}
      style={styles.background}
    >
      <Animated.View style={[styles.flashOverlay, flashStyle]} pointerEvents="none" />

      {/* PAUSE BUTTON */}
      {!gameOver && !gameWon && (
        <TouchableOpacity style={styles.pauseButton} onPress={pauseGame}>
          <Text style={styles.pauseText}>⏸</Text>
        </TouchableOpacity>
      )}

      <View style={styles.overlay}>
        <Text style={styles.title}>{areaName}: Defense</Text>

        <Text style={styles.hearts}>
          {Array.from({ length: lives })
            .map(() => "❤️")
            .join(" ")}
        </Text>

        <Text style={styles.score}>🔥 Score: {score}</Text>

        <Animated.View style={[styles.firewallSpriteContainer, firewallShakeStyle]}>
          <Image
            source={require("@/assets/images/firewallSprite.png")}
            style={styles.firewallSprite}
          />
        </Animated.View>



        <GameEngine
          ref={engine}
          systems={[updateHandler]}
          entities={{}}
          style={styles.gameContainer}
        >
          {packets.map((packet) => (
            <TouchableOpacity
              key={packet.id}
              style={[styles.packet, { left: packet.x, top: packet.y }]}
              onPress={() => handleTap(packet.id, packet.x, packet.y)}
            >
              <Text style={styles.packetText}>💀</Text>
            </TouchableOpacity>
          ))}

          {particles.map((p) => (
            <View
              key={p.id}
              style={[styles.particle, { left: p.x, top: p.y, opacity: p.life / 20 }]}
            />
          ))}
        </GameEngine>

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

            <TouchableOpacity style={styles.restartButton} onPress={handleGameComplete}>
              <Text style={styles.restartText}>Continue</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* COUNTDOWN */}
        {countdown !== null && (
          <View style={styles.countdownContainer}>
            <Text style={styles.countdownText}>
              {countdown === 0 ? "GO!" : countdown}
            </Text>
          </View>
)}
        {/* PAUSE OVERLAY (BLUR) */}
        {paused && countdown === null && (
          <BlurView intensity={100} tint="dark" style={styles.blurOverlay}>
            <Text style={styles.pausedTitle}>PAUSED</Text>

            <TouchableOpacity style={styles.resumeButton} onPress={resumeGame}>
              <Text style={styles.resumeText}>Resume</Text>
            </TouchableOpacity>
          </BlurView>
        )}
      </View>

        <TouchableOpacity
          style={styles.backArrow}
          onPress={() =>
            router.replace({
              pathname: '/areas/[areaId]',
              params: { areaId: areaId?.toString() },
            })
          }
        >
          <Ionicons name="arrow-back" size={28} color="#FFD700" />
        </TouchableOpacity>

    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  gameContainer: {
    flex: 1,
  },

  pauseButton: {
    position: "absolute",
    top: 60,
    right: 10,
    zIndex: 100,
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 10,
    borderRadius: 50,
  },

  pauseText: {
    fontSize: 24,
    color: "white",
  },

  blurOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },

  pausedTitle: {
    fontSize: 40,
    color: "white",
    fontWeight: "bold",
    marginBottom: 30,
  },

  resumeButton: {
    backgroundColor: "#00d4ff",
    paddingVertical: 12,
    paddingHorizontal: 35,
    borderRadius: 14,
  },

  resumeText: {
    color: "black",
    fontSize: 20,
    fontWeight: "bold",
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
    top: 100,
    left: 20,
    fontSize: 20,
    color: "#00d4ff",
    fontWeight: "bold",
  },

  hearts: {
    position: "absolute",
    top: 100,
    right: 60,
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

  title: {
    position: "absolute",
    top: 60,
    left: 20,
    fontSize: 28,
    color: "#FFD700",
    fontWeight: "bold",
    zIndex: 10,
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },

  countdownContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },

  countdownText: {
    fontSize: 100,
    color: "white",
    fontWeight: "bold",
    textShadowColor: "#000",
    textShadowRadius: 10,
    padding: 10,
  },
  backArrow: {
    position: 'absolute',
    top: 30,
    left: 16,
    zIndex: 10,
  },
});
