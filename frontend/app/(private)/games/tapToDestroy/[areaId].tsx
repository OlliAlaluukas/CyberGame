import React, { useRef, useState, useEffect, useCallback } from "react";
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
import { useLocalSearchParams, router } from "expo-router";
import { API_URL } from "@/constants/backendUrl";
import { useAuth } from '@/context/AuthContext'; 
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import { Alert } from "react-native";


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



export default function tapToDestroy() {
  useKeepAwake();
  const engine = useRef<GameEngine | null>(null);
  const { areaId } = useLocalSearchParams();
  const { user, reloadUser } = useAuth(); 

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
  const [areaName, setAreaName] = useState<string>("Firewall Fortress");
  const [educationalMessages, setEducationalMessages] = useState<string[]>([]);

  // Damage effect flag
  const [damageEventFlag, setDamageEventFlag] = useState(false);

  // ---------------------------
  // AUDIO
  // ---------------------------
  const tapPlayer = useAudioPlayer(require("@/assets/sounds/tap.wav"));
  const damagePlayer = useAudioPlayer(
    require("@/assets/sounds/damage.wav")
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

  useEffect(() => {
    async function fetchAreaAndMessages() {
        try {
          if (!areaId) return;

          // 1. Fetch area name
          const res = await fetch(`${API_URL}/areas/${areaId}`);
          const area = await res.json();
          setAreaName(area.name);

          // 2. Fetch messages for this area
          const resMessages = await fetch(`${API_URL}/areas/${areaId}/educational-messages`);
          if (!resMessages.ok) throw new Error("Failed to fetch educational messages");
          const educationalMessageObjects: { areaId: string; text: string; }[] = await resMessages.json();

          
          const textMessages: string[] = educationalMessageObjects.map(item => item.text);
          setEducationalMessages(textMessages);

        } catch (err) {
          console.error(err);
        }
    }
    fetchAreaAndMessages();
  }, [areaId]);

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


  const handleGameComplete = useCallback(async () => {
    if (!user || !areaId) {
      console.error("User or Area ID not authenticated/present.");
      return; 
    }
    
    try {
        const token = await AsyncStorage.getItem('idToken'); 
        if (!token) throw new Error("User token not found");

        const completeRes = await fetch(`${API_URL}/progress/${areaId}/complete-game`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });
        if (!completeRes.ok) throw new Error("Failed to register game completion via backend");
      
        const result = await completeRes.json();
        
        // 2. Reload user to update frontend
        reloadUser(); 

        

        Alert.alert(
            "Congratulations! 🎉",
            `You completed the game of ${areaName}.`,
            [
                { 
                    text: "OK", 
                    onPress: () => {
                      setScore(0);
                      setLives(5);
                      setPackets([]);
                      setParticles([]);
                      setGameOver(false);
                      setGameWon(false);

                      // Check if next area is unlocked 
                      if (result.unlocked_next_area) {
                      Alert.alert("Area unlocked!", "You have completed all the requirements; the next area is now available");
                      router.replace(`/mapScreen`);
                      } else {
                      Alert.alert("A piece is missing!", "Now you must complete the multiple-choice Quiz to unlock the next area.");
                      router.replace(`/areas/${areaId}`);
                      }
                    } 
                },
            ]
        );
    } catch (err) {
        console.error("Error in Game completion:", err);
        Alert.alert("Error", "Unable to record completion. Please try again later");
        router.replace(`/areas/${areaId}`);
    }
    
  }, [user, reloadUser, areaId, areaName])  ;
  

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
      setParticles([])
    } 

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
  // TAP TO DESTROY PACKET
  // ---------------------------
  const handleTap = (id: number, x: number, y: number) => {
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
      source={require("@/assets/images/blue-background.avif")}
      style={styles.background}
    >
      {/* DAMAGE FLASH */}
      <Animated.View
        style={[styles.flashOverlay, flashStyle]}
        pointerEvents="none"
      />

      <View style={styles.overlay}>
        <Text style={styles.title}>{areaName}: Defense</Text> 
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
                onPress={handleGameComplete} 
            >
                <Text style={styles.restartText}>Continue</Text> 
            </TouchableOpacity>

            {/*}
            <TouchableOpacity 
                style={[styles.restartButton, { marginTop: 10 }]}
                onPress={() => {
                    setScore(0);
                    setLives(5);
                    setPackets([]);
                    setParticles([]);
                    setGameOver(false);
                    setGameWon(false);
                    handleGameComplete();
                }}
            >
                <Text style={styles.restartText}>Play Again</Text>
            </TouchableOpacity> */}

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
    top: 100,
    left: 20,
    fontSize: 20,
    color: "#00d4ff",
    fontWeight: "bold",
  },

  hearts: {
    position: "absolute",
    top: 100,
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
});
