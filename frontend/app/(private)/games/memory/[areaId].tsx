
import React, { useEffect, useMemo, useState, useCallback  } from "react";
import {View, Text, TouchableOpacity, StyleSheet, FlatList, Dimensions, Alert, ImageBackground, Image} from "react-native";
import { API_URL } from "@/constants/backendUrl";
import { useLocalSearchParams, router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
const cardBackImage = require("@/assets/images/backCards.png");
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from '@expo/vector-icons';

type Card = {
  id: string;
  key: string; 
  label: string; 
  flipped?: boolean;
  matched?: boolean;
};

function shuffle<T>(arr: T[]) {
  return arr
    .map((a) => ({ sort: Math.random(), value: a }))
    .sort((a, b) => a.sort - b.sort)
    .map((a) => a.value);
}

export default function memory() {
  const { areaId } = useLocalSearchParams();
  const [cards, setCards] = useState<Card[]>([]);
  const [first, setFirst] = useState<number | null>(null);
  const [second, setSecond] = useState<number | null>(null);
  const [lock, setLock] = useState(false);
  const [areaName, setAreaName] = useState<string>("Password City");
  const [startTime, setStartTime] = useState<number | null>(null); 
  const [endTime, setEndTime] = useState<number | null>(null);
  const [originalDeck, setOriginalDeck] = useState<Card[]>([]);
  const { user, reloadUser } = useAuth(); 

  
const startGame = useCallback(async () => {
    try {
        if (!areaId) return;

        // 1. Fetch area name
        const res = await fetch(`${API_URL}/areas/${areaId}`);
        const area = await res.json();
        setAreaName(area.name);

        // 2. Fetch cards
        const resCards = await fetch(`${API_URL}/areas/${areaId}/cards`);
        if (!resCards.ok) throw new Error("Failed to fetch cards");
        const cardsData: { key: string; labelA: string; labelB: string }[] = await resCards.json();


        const deck: Card[] = [];
        cardsData.forEach((p) => {
          deck.push({ id: `${p.key}-A`, key: p.key, label: p.labelA });
          deck.push({ id: `${p.key}-B`, key: p.key, label: p.labelB });
        });
        
        const shuffledDeck = shuffle(deck);
        setOriginalDeck(deck);
        
        setCards(shuffledDeck);
        setFirst(null);
        setSecond(null);
        setLock(false);
        setEndTime(null);
        setStartTime(Date.now()); 
        
    } catch (err) {
        console.error("Error starting game:", err);
    }
}, [areaId]);

  useFocusEffect(
    useCallback(() => {
        startGame();
    }, [startGame]) 
);
  
  useEffect(() => {
    if (first === null || second === null) return;
    if (first === second) {
      setSecond(null);
      return;
    }
    const c1 = cards[first];
    const c2 = cards[second];
    if (!c1 || !c2) return;

    setLock(true);
    if (c1.key === c2.key) {
      setCards((prev) =>
        prev.map((c, i) =>
          i === first || i === second ? { ...c, matched: true, flipped: true } : c
        )
      );
      setTimeout(() => {
        setFirst(null);
        setSecond(null);
        setLock(false);
      }, 600);
    } else {
      setCards((prev) =>
        prev.map((c, i) =>
          i === first || i === second ? { ...c, flipped: true } : c
        )
      );
      setTimeout(() => {
        setCards((prev) =>
          prev.map((c, i) =>
            i === first || i === second ? { ...c, flipped: false } : c
          )
        );
        setFirst(null);
        setSecond(null);
        setLock(false);
      }, 900);
    }
  }, [first, second]);

  const remaining = useMemo(() => cards.filter((c) => !c.matched).length, [cards]);


  const handleComplete = useCallback(async (finalTimeInSeconds: number) => {
    if (!user || !areaId) {
      console.error("User or Area ID not authenticated/present.");
      return; 
    }
    
    try {
      const token = await AsyncStorage.getItem('idToken'); 
      if (!token) throw new Error("User token not found");

      saveHighscoreForMemory(finalTimeInSeconds);
      // 1. Call complete-game
      const completeRes = await fetch(`${API_URL}/progress/${areaId}/complete-game`, { 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
      });

      if (!completeRes.ok) throw new Error("Failed to register game completion via backend");
      
      const result = await completeRes.json();
      
      // 2. Reload user to update frontend
      reloadUser(); 

      // 3. show alert and go back 
      Alert.alert(
        "Congratulations! 🎉",
        `You completed the memory game of ${areaName}.`,
        [
          { 
            text: "OK", 
            onPress: () => {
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
    }
  }, [user, reloadUser, areaId, areaName]);


  const onCardPress = (index: number) => {
    if (lock) return;
    const c = cards[index];
    if (c.matched || c.flipped) return;
    setCards((prev) => prev.map((card, i) => (i === index ? { ...card, flipped: true } : card)));
    if (first === null) setFirst(index);
    else if (second === null) setSecond(index);
  };

  useEffect(() => {
    if (cards.length > 0 && remaining === 0 && endTime === null) { 
      setEndTime(Date.now());
      
      const durationMs = Date.now() - startTime!; 
      const finalTimeNumeric = parseFloat((durationMs / 1000).toFixed(2));
      
      setTimeout(() => handleComplete(finalTimeNumeric), 700); 
    }
  }, [remaining, cards, endTime, startTime, handleComplete]);

  const saveHighscoreForMemory = useCallback(async (finalTime: number) => {
    if (!areaId) {
        console.error("Cannot submit highscore: Area ID is missing.");
        return;
    }

    try {
      const token = await AsyncStorage.getItem("idToken");
        if (!token) return;

      const res = await fetch(`${API_URL}/highscore/submit`, {
          method: "POST",
          headers: {
              "Authorization": `Bearer ${token}`,
              "Content-Type": "application/json",
          },
          body: JSON.stringify({ 
              areaId: areaId, 
              score: finalTime,          
              metricType: "time"         
          }),
      });
    
      if (!res.ok) {
        const errorDetails = await res.text();
        console.error("Highscore submission failed:", errorDetails);
      }
      console.log(`Time submitted: ${finalTime} seconds.`);

    } catch (err) {
      console.error("Failed to submit memory highscore:", err);
    }
  }, []);


  const numColumns = 4;
  const { width } = Dimensions.get("window");
  const totalMargin = 6 * 2 * numColumns; 
  const tileSize = Math.floor((width - 32 - totalMargin) / numColumns);

  const renderItem = ({ item, index }: { item: Card; index: number }) => {
    const isFlipped = item.flipped || item.matched;

    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => onCardPress(index)}
        activeOpacity={0.8}
        style={[styles.card, { width: tileSize, height: tileSize }]}
        disabled={item.matched}
      >
        <View 
          style={[
            styles.cardInner, 
            isFlipped ? styles.cardFront : styles.cardBack
          ]}
        >
          <Image
            source={cardBackImage}
            style={[
              styles.cardBackImage,
              { opacity: isFlipped ? 0 : 1 }
            ]}
            resizeMode="cover"
            fadeDuration={0} 
          />

          <Text 
            style={styles.cardText}
          >
            {isFlipped? item.label : " "}
          </Text>

        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{areaName} Memory</Text>
      <Text style={styles.subtitle}>Find matching pairs</Text>

      <View style={styles.board}>
        <FlatList
          data={cards}
          renderItem={renderItem}
          keyExtractor={(c) => c.id}
          numColumns={numColumns}
          scrollEnabled={false}
        />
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

    </View>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    padding: 16, 
    backgroundColor: "#0e1628", 
    alignItems: "center" 
  },
  title: { 
    color: "#FFD700", 
    fontSize: 28, 
    fontWeight: "bold", 
    marginTop: 50,
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },
  subtitle: { 
    color: "#ccc", 
    marginBottom: 50 
  },
  board: { 
    marginTop: 8, 
    width: "100%", 
    alignItems: "center" 
  },
  card: { 
    margin: 6, 
    borderRadius: 5, 
    overflow: "hidden" 
  },
  cardInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBack: { 
    backgroundColor: "#182847" 
  },
  cardFront: { 
    backgroundColor: "#27406a" 
  },
  cardText: { 
    color: "#fff", 
    fontSize: 9, 
    textAlign: "center", 
    padding: 6,
    flexWrap: "nowrap"
  },
  loadingOverlay: {
    position: "absolute",
    top: "45%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  cardBackImage: {
    position: 'absolute', 
    top: 0,
    left: 0,
    width: '100%',  
    height: '100%',   
    zIndex: 0,      
  },
  backArrow: {
    position: 'absolute',
    top: 50,
    left: 16,
    zIndex: 10,
  },
});
