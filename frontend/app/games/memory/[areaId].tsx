// frontend/app/games/PasswordMemoryGame.tsx
import React, { useEffect, useMemo, useState } from "react";
import {View, Text, TouchableOpacity, StyleSheet, FlatList, Dimensions, Alert} from "react-native";
import { API_URL } from "../../../constants/backendUrl";
import { useLocalSearchParams, router } from "expo-router";


type Card = {
  id: string;
  key: string; 
  label: string; 
  flipped?: boolean;
  matched?: boolean;
};

const PAIRS = [
  { key: "symbols", labelA: "Symbols ✨", labelB: "@#$%" },
  // { key: "length", labelA: "Length 📏", labelB: "≥12 chars" },
  // { key: "reuse", labelA: "Unique 🔑", labelB: "Never reuse passwords" },
  // { key: "personal", labelA: "No personal info 🚫", labelB: "Avoid obvious info" },
  // { key: "mix", labelA: "Mix Cases 🔠", labelB: "Use lowercase + UPPER + numbers" },
  // { key: "2fa", labelA: "2FA 🔐", labelB: "Enable two-factor authentication" },
  // { key: "change", labelA: "Update 🔄", labelB: "Change passwords regularly" },
  // { key: "privacy", labelA: "Keep secret 🤫", labelB: "Store passwords safely" },
  // { key: "sequential", labelA: "Sequence ❌", labelB: "Avoid sequential chars" },
  // { key: "random", labelA: "Random 🎲", labelB: "Generate random passwords" },
  // { key: "passwordManager", labelA: "Manager 📂", labelB: "Use a password manager" },
  // { key: "acronyms", labelA: "Acronyms 🔤", labelB: "Use acronyms & substitutions" },
];

function shuffle<T>(arr: T[]) {
  return arr
    .map((a) => ({ sort: Math.random(), value: a }))
    .sort((a, b) => a.sort - b.sort)
    .map((a) => a.value);
}

export default function PasswordMemoryGame() {
  const { areaId } = useLocalSearchParams();
  const [cards, setCards] = useState<Card[]>([]);
  const [first, setFirst] = useState<number | null>(null);
  const [second, setSecond] = useState<number | null>(null);
  const [lock, setLock] = useState(false);

  
  useEffect(() => {
    const deck: Card[] = [];
    PAIRS.forEach((p, idx) => {
      deck.push({ id: `${idx}-A`, key: p.key, label: p.labelA });
      deck.push({ id: `${idx}-B`, key: p.key, label: p.labelB });
    });
    setCards(shuffle(deck));
  }, []);

  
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

  async function handleComplete() {
    try {
      // 1. Fetch all areas
      const resAreas = await fetch(`${API_URL}/areas/`);
      if (!resAreas.ok) throw new Error("Failed to fetch areas");
      const areas: { id: string; name: string; order: number; locked: boolean }[] =
        await resAreas.json();

      // 2. Find current area
      const currentArea = areas.find((a) => a.id === areaId?.toString());
      if (!currentArea) throw new Error("Current area not found");

      // 3. Show the completion alert first
      Alert.alert(
        "Completed!",
        `You completed ${currentArea.name}`,
        [
          {
            text: "OK",
            onPress: async () => {
              try {
                // 4. Find next area
                const nextArea = areas
                  .filter((a) => a.order > currentArea.order)
                  .sort((a, b) => a.order - b.order)[0];

                if (!nextArea) {
                  Alert.alert("Completed!", "You completed all areas!", [
                    { text: "OK", onPress: () => router.back() },
                  ]);
                  return;
                }

                // 5. Unlock next area
                // TODO: what if it is already unlocked?
                const unlockRes = await fetch(`${API_URL}/areas/${nextArea.id}/unlock/`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                });
                if (!unlockRes.ok) throw new Error("Unlock request failed");

                // 6. go back and Show success alert
                // TODO: the image is not updated
                router.back();
                Alert.alert(
                  "Area unlocked!",
                  `${nextArea.name} is now unlocked on the map.`,
                  [{ text: "OK" }]
                );
              } catch (err) {
                console.error(err);
                Alert.alert("Error", "Could not unlock next area. Try again.");
              }
            },
          },
        ]
      );
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Could not fetch areas.");
    }
  }




  const onCardPress = (index: number) => {
    if (lock) return;
    const c = cards[index];
    if (c.matched || c.flipped) return;
    setCards((prev) => prev.map((card, i) => (i === index ? { ...card, flipped: true } : card)));
    if (first === null) setFirst(index);
    else if (second === null) setSecond(index);
  };

  useEffect(() => {
    if (cards.length > 0 && remaining === 0) {
      setTimeout(() => handleComplete(), 700);
    }
  }, [remaining, cards]);

  const numColumns = 4;
  const { width } = Dimensions.get("window");
  const totalMargin = 6 * 2 * numColumns; 
  const tileSize = Math.floor((width - 32 - totalMargin) / numColumns);

  const renderItem = ({ item, index }: { item: Card; index: number }) => {
    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => onCardPress(index)}
        activeOpacity={0.8}
        style={[styles.card, { width: tileSize, height: tileSize }]}
        disabled={item.matched}
      >
        <View style={[styles.cardInner, item.flipped || item.matched ? styles.cardFront : styles.cardBack]}>
          <Text
            style={styles.cardText}   
          >
            {item.flipped || item.matched ? item.label : "?"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Password Memory</Text>
      <Text style={styles.subtitle}>Find matching pairs of password tips</Text>

      <View style={styles.board}>
        <FlatList
          data={cards}
          renderItem={renderItem}
          keyExtractor={(c) => c.id}
          numColumns={numColumns}
          scrollEnabled={false}
        />
      </View>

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
    marginTop: 20 
  },
  subtitle: { 
    color: "#ccc", 
    marginBottom: 12 
  },
  board: { 
    marginTop: 8, 
    width: "100%", 
    alignItems: "center" 
  },
  card: { 
    margin: 6, 
    borderRadius: 8, 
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
});
