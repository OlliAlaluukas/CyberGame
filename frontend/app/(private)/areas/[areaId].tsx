import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { API_URL } from "@/constants/backendUrl";
import { useAuth } from '@/context/AuthContext'; 
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';



type AreaData = { 
    name: string; 
    id: string; 
    gameType : 'memory' | 'tapToDestroy' | 'sequencer' | string;
} | null;
type ProgressState = { gameCompleted: boolean; quizCompleted: boolean } | null;
type ProgressDocument = { 
    [areaId: string]: { 
        isUnlocked: boolean; 
        gameCompleted: boolean; 
        quizCompleted: boolean; 
    } 
} | null;


const COLORS = {
    completedGame: '#4CAF50', 
    completedQuiz: '#2196F3',   
    incomplete: '#CCCCCC',      
};

export default function AreaScreen() {
    
    const { user } = useAuth();
    const { areaId } = useLocalSearchParams();
    
    const [areaData, setAreaData] = useState<AreaData>(null);
    const [progressData, setProgressData] = useState<ProgressState>(null);
    const [isLoading, setIsLoading] = useState(true);

    const currentAreaId = areaId?.toString() ?? null;

    
    useEffect(() => {
        if (!currentAreaId || !user) {
            setIsLoading(false);
            return;
        }

        async function fetchAreaDetailsAndProgress() { 
            try {
                // 1. Fetch Area Name 
                const resArea = await fetch(`${API_URL}/areas/${currentAreaId}`);
                if (!resArea.ok) throw new Error("Failed to fetch area details");
                const area = await resArea.json();
                setAreaData(area);

                // 2. fetch user 
                const token = await AsyncStorage.getItem('idToken');
                if (!token) throw new Error("Authentication token not found.");
                
                const resProgress = await fetch(`${API_URL}/progress/me`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });

                if (!resProgress.ok) throw new Error("Failed to fetch user progress");
                const fullProgress: ProgressDocument = await resProgress.json();

                // 3. fetch user progress
                const areaProgress = fullProgress?.[currentAreaId] || {
                    gameCompleted: false, 
                    quizCompleted: false,
                };

                setProgressData({
                    gameCompleted: areaProgress.gameCompleted || false, 
                    quizCompleted: areaProgress.quizCompleted || false,
                });

            } catch (err) {
                console.error("Failed to fetch area details:", err);
            } finally {
                setIsLoading(false);
            }
        }

        fetchAreaDetailsAndProgress();
    }, [currentAreaId, user]); 

    
    if (isLoading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#FFD700" />
                <Text style={styles.loadingText}>Loading area details...</Text>
            </View>
        );
    }
    

    if (!currentAreaId || !areaData || !progressData) {
        return <Text style={styles.title}>Error: Data not found.</Text>;
    }

    const { gameCompleted, quizCompleted } = progressData;

    // TODO: handle other games
    const handleNavigation = (activityType: 'game' | 'quiz') => {
        let routeSegment: string;
    
        if (activityType === 'game' && areaData?.gameType) {
            routeSegment = areaData.gameType; 
        } else if (activityType === 'quiz') {
            routeSegment = 'multipleChoice'; 
        } else {
            console.error("Activity type or game type is undefined.");
            return; 
        }

        router.push(`../games/${routeSegment}/${currentAreaId}`);
    };
    
    const gameColor = gameCompleted ? COLORS.completedGame : COLORS.incomplete;
    const quizColor = quizCompleted ? COLORS.completedQuiz : COLORS.incomplete;


    return (
        <View style={styles.container}>
            <Text style={styles.title}>{areaData.name}</Text>
            <Text style={styles.subtitle}>Complete both to unlock next area</Text>
            
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.replace('/(private)/mapScreen')}
                >
                <Ionicons name="arrow-back" size={28} color="#FFD700" />
            </TouchableOpacity>

            <View style={styles.puzzleContainer}>
                <TouchableOpacity
                    style={[styles.half, { backgroundColor: gameColor }]}
                    onPress={() => handleNavigation('game')}
                    activeOpacity={0.8}
                >
                    <Text style={styles.buttonText}>Game</Text>
                    {gameCompleted && <Text style={styles.statusText}>✅ Completed</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.half, { backgroundColor: quizColor }]}
                    onPress={() => handleNavigation('quiz')}
                    activeOpacity={0.8}
                >
                    <Text style={styles.buttonText}>Quiz</Text>
                    {quizCompleted && <Text style={styles.statusText}>✅ Completed</Text>}
                </TouchableOpacity>
            </View>  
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
        position: 'absolute', 
        top: 18,         
        color: "#FFD700", 
        fontSize: 28, 
        fontWeight: "bold", 
        marginTop: 50,
        textShadowColor: "#000",
        textShadowOffset: { width: 2, height: 2 },
        textShadowRadius: 6,
    },
    subtitle: { 
        position: 'absolute', 
        top: 110,
        color: "#ccc", 
    },
    loadingText: {
        color: "#FFD700",
        marginTop: 10,
        fontSize: 16,
    },
    puzzleContainer: {
        flexDirection: 'row', 
        width: '90%', 
        height: 80,
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    half: {
        flex: 1, 
        justifyContent: 'center',
        alignItems: 'center',
        padding: 5,
        borderRightWidth: 1, 
        borderColor: 'rgba(0,0,0,0.2)',
    },
    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
        textAlign: 'center',
    },
    statusText: {
        color: '#FFFFFF',
        fontSize: 12,
        marginTop: 4,
        fontWeight: '600'
    },
    backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    zIndex: 10,
    },

});