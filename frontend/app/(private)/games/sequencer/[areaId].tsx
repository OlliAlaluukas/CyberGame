import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { API_URL } from "@/constants/backendUrl";
import { useAuth } from '@/context/AuthContext';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { Ionicons } from '@expo/vector-icons';


interface SequenceItem {
    label: string;
    description: string; 
    order: number;
}

interface SequencerPuzzle {
    puzzleTitle: string;
    correctSequence: SequenceItem[]; 
    areaId: string;
}

interface DraggableItem {
    key: string;
    label: string;
    description: string; 
    order: number; 
}


function shuffle<T>(arr: T[]): T[] {
    return arr
        .map((a) => ({ sort: Math.random(), value: a }))
        .sort((a, b) => a.sort - b.sort)
        .map((a) => a.value);
}



export default function SequencerScreen() {
    const { areaId } = useLocalSearchParams();
    const { idToken, reloadUser } = useAuth();

    const [allPuzzles, setAllPuzzles] = useState<SequencerPuzzle[]>([]);
    const [currentPuzzleIndex, setCurrentPuzzleIndex] = useState(0);
    const [localSequence, setLocalSequence] = useState<DraggableItem[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [areaName, setAreaName] = useState<string>("Phishing Bay");
    
    const currentPuzzle = allPuzzles[currentPuzzleIndex];


    const initializePuzzleSequence = useCallback((puzzles: SequencerPuzzle[], index: number) => {
        if (puzzles.length === 0 || index >= puzzles.length) return;

        const puzzleToLoad = puzzles[index];
        
    
        const newSequence = puzzleToLoad.correctSequence.map((item, seqIndex) => ({
            key: `${puzzleToLoad.areaId}-${index}-${seqIndex}`, 
            label: item.label,
            description: item.description,
            order: item.order, 
        }));
        
        setLocalSequence(shuffle(newSequence));
        setCurrentPuzzleIndex(index);
    }, []); 


    useEffect(() => {
        async function fetchAreaAndPuzzle() {
            try {
                if (!areaId) return;

                // 1. Fetch area name
                const res = await fetch(`${API_URL}/areas/${areaId}`);
                const area = await res.json();
                setAreaName(area.name);

                // 2. fetch puzzle for this area
                const response = await fetch(`${API_URL}/areas/${areaId}/sequencer`);
                if (!response.ok) {
                    throw new Error("Unable to load puzzle sequencer.");
                }
                const data: SequencerPuzzle[] = await response.json();

                if (data.length === 0) {
                    setError("Nessun puzzle sequencer trovato per quest'area.");
                    return;
                }
                
                setAllPuzzles(data);
                initializePuzzleSequence(data, 0);

            } catch (err) {
                console.log(err);
            } finally {
                setIsLoading(false);
            }
        }

        fetchAreaAndPuzzle();
    }, [areaId, initializePuzzleSequence]);

  
    const handleGameComplete = useCallback(async () => {
        if (!idToken || !areaId || !currentPuzzle) return;

        try {
            const response = await fetch(`${API_URL}/progress/${areaId}/complete-game`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${idToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error("Failed to register game completion.");
            }
            
            const result = await response.json();

            await reloadUser(); 

            Alert.alert(
                "Congratulations! 🎉",
                `You have completed the sequencer puzzle of ${areaName}!`,
                [
                    { 
                        text: "OK", 
                        onPress: () => {
                            setCurrentPuzzleIndex(0);
                            setLocalSequence([]);
                            initializePuzzleSequence(allPuzzles, 0); 
                            if (result.unlocked_next_area) {
                                Alert.alert("Area unlocked!", "You have completed all the requirements; the next area is now available");
                                router.replace(`/mapScreen`);
                            } else {
                                Alert.alert("A piece is missing!", "Now you must complete the game to unlock the next area.");
                                router.replace(`/areas/${areaId}`);
                            }
                        } 
                    }
                ]
            );

        } catch (e) {
            console.error("Sequencer completion error:", e);
            Alert.alert("Error", "Unable to record completion. Please try again later");
            router.replace(`/areas/${areaId}`);
        }
    }, [idToken, areaId, reloadUser, currentPuzzle]);



    const checkSequence = useCallback(() => {
        if (!currentPuzzle) return;
 
        const isCorrect = localSequence.every((item, i) => item.order === i+1);
        

        if (isCorrect) {
            if (currentPuzzleIndex < allPuzzles.length - 1) {
                
                const nextIndex = currentPuzzleIndex + 1;

                initializePuzzleSequence(allPuzzles, nextIndex);
            } else {
                handleGameComplete();
            }
        } else {
            Alert.alert(
                "Wrong sequence ❌",
                "The order is not correct. Try again!",
                [
                    { text: "Try again", style: 'cancel' } 
                ]
            );
        }
    }, [localSequence, allPuzzles, currentPuzzleIndex, initializePuzzleSequence, handleGameComplete]);


    const renderItem = ({ item, drag, isActive }: RenderItemParams<DraggableItem>) => {
        return (
            <TouchableOpacity
                onLongPress={drag} 
                style={[
                    styles.draggableItem, 
                    isActive && styles.activeItem,
                    { paddingVertical: 15 } 
                ]}
                disabled={isActive}
            >
                <View>
                    <Text style={styles.itemLabel}>{item.label}</Text> 
                    <Text style={styles.itemDescription}>{item.description}</Text>
                </View>
            </TouchableOpacity>
        );
    };

   
    if (isLoading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#FFD700" />
                <Text style={styles.loadingText}>Loading Puzzle...</Text>
            </View>
        );
    }

    if (error) {
        return (
             <View style={styles.container}>
                <Text style={styles.errorTitle}>Puzzle not available</Text>
                <Text style={styles.errorText}>{error || "No puzzle found for this area"}</Text>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Text style={styles.checkButtonText}>Back to the screen area</Text>
                </TouchableOpacity>
            </View>
        );
    }


    return (
        <View style={styles.container}>
            <Text style={styles.title}>{currentPuzzle.puzzleTitle}</Text>
            <Text style={styles.subtitle}>Order the steps</Text>

            <Text style={styles.progressText}>
                Puzzle {currentPuzzleIndex + 1} / {allPuzzles.length}
            </Text>

            <View style={styles.draggableArea}>
                 <DraggableFlatList
                    data={localSequence}
                    onDragEnd={({ data }) => {
                        console.log("DEBUG: Drag Ended. New order:", data.map(item => item.order));
                        setLocalSequence(data);
                    }}
                    keyExtractor={(item) => item.key}
                    renderItem={renderItem}
                    activationDistance={10} 
                    scrollEnabled={false} 
                />
            </View>
            
            <TouchableOpacity 
                style={styles.checkButton}
                onPress={checkSequence}
            >
                <Text style={styles.checkButtonText}>Verify sequence</Text>
            </TouchableOpacity>
            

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
    container: {
        flex: 1, 
        padding: 16, 
        backgroundColor: "#0e1628", 
        alignItems: "center",
        justifyContent: 'center',
    },
    title: { 
        color: "#FFD700", 
        fontSize: 26, 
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
    progressText: {
        fontSize: 16,
        color: "#ccc",
        marginBottom: 30,
    },
    loadingText: {
        color: "#FFD700",
        marginTop: 10,
        fontSize: 16,
    },
    errorTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ff4444',
        marginBottom: 10,
    },
    errorText: {
        color: '#aaa',
        textAlign: 'center',
        marginBottom: 20,
    },
    backButton: {
        backgroundColor: '#2196F3',
        paddingVertical: 10,
        paddingHorizontal: 30,
        borderRadius: 8,
    },
    draggableArea: {
        width: '100%',
        flex: 1,
        paddingVertical: 10,
    },
    draggableItem: {
        backgroundColor: '#182847',
        padding: 15,
        marginVertical: 6,
        borderRadius: 8,
        borderLeftWidth: 5,
        borderColor: '#4CAF50',
    },
    activeItem: {
        opacity: 0.8,
        borderLeftWidth: 5,
        borderColor: '#FFD700',
    },
    itemLabel: {
        color: 'white',
        fontSize: 16,
    },
    itemDescription: { 
        color: '#ccc', 
        fontSize: 12,
        lineHeight: 16,
    },
    checkButton: {
        backgroundColor: '#2196F3',
        paddingVertical: 15,
        paddingHorizontal: 40,
        borderRadius: 10,
        marginTop: 20,
        marginBottom: 10,
    },
    checkButtonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 18,
    },
    backArrow: {
        position: 'absolute',
        top: 40,
        left: 16,
        zIndex: 10,
    },
});