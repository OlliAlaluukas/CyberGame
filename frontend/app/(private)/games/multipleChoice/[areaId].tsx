import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { API_URL } from "@/constants/backendUrl";
import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

type Question = {
    areaId: string;
    questionText: string;
    options: string[];
    correctIndex: number;
};


function shuffle<T>(arr: T[]): T[] {
    return arr
        .map((a) => ({ sort: Math.random(), value: a }))
        .sort((a, b) => a.sort - b.sort)
        .map((a) => a.value);
}

export default function MultipleChoiceQuizScreen() {
    const { areaId } = useLocalSearchParams();
    const { idToken, reloadUser } = useAuth();

    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [areaName, setAreaName] = useState<string>("Password City");
    

    useEffect(() => {
        async function fetchAreaAndQuestions() {
            try {
                if (!areaId) return;
                
                // 1. Fetch area name
                const res = await fetch(`${API_URL}/areas/${areaId}`);
                const area = await res.json();
                setAreaName(area.name);

                // 2. Fetch questions for this area
                const response = await fetch(`${API_URL}/areas/${areaId}/quiz`);
                if (!response.ok) {
                    throw new Error("Unable to load quiz questions.");
                }
                const data: Question[] = await response.json();
                
                setQuestions(shuffle(data));
                
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        }

        fetchAreaAndQuestions();
    }, [areaId]);


    const handleQuizCompletion = useCallback(async () => {
        if (!idToken || !areaId) return;

        try {
            const response = await fetch(`${API_URL}/progress/${areaId}/complete-quiz`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${idToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error("Failed to register quiz completion.");
            }
            
            const result = await response.json();

            await reloadUser(); 

            Alert.alert(
                "Congratulations! 🎉",
                "You have completed the quiz successfully!",
                [
                    { 
                        text: "OK", 
                        onPress: () => {
                            setCurrentQuestionIndex(0);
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
            console.error("Quiz completion error:", e);
            Alert.alert("Error", "Unable to record completion. Please try again later");
            router.replace(`/areas/${areaId}`);
        }
    }, [idToken, areaId, reloadUser]);


    const handleAnswer = (selectedIndex: number) => {
        const currentQuestion = questions[currentQuestionIndex];
        
        if (selectedIndex !== currentQuestion.correctIndex) {
            Alert.alert(
                "Wrong! ❌",
                "You got the answer wrong. Please restart the Quiz from the beginning.",
                [
                    { text: "OK", onPress: () => router.replace(`/areas/${areaId}`)  } 
                ]
            );
            setCurrentQuestionIndex(0);
            return; 
        }

        // if the answer is right
        const nextIndex = currentQuestionIndex + 1;

        if (nextIndex < questions.length) {
            setCurrentQuestionIndex(nextIndex);
        } else {
            handleQuizCompletion();
        }
    };


    if (isLoading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#FFD700" />
                <Text style={styles.loadingText}>Loading Quiz...</Text>
            </View>
        );
    }

    if (error || questions.length === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.errorTitle}>Quiz not available </Text>
                <Text style={styles.errorText}>{error || "No questions found for this area.."}</Text>
                <TouchableOpacity onPress={() => router.replace(`/areas/${areaId}`)} style={styles.backButton}>
                    <Text style={styles.backButtonText}>Back to screen Area</Text>
                </TouchableOpacity>
            </View>
        );
    }
    
    const currentQuestion = questions[currentQuestionIndex];
    const shuffledOptions = shuffle(currentQuestion.options.map((text, originalIndex) => ({ text, originalIndex })));


    return (
        <View style={styles.container}>
            <Text style={styles.title}>{areaName} Quiz</Text>
            <Text style={styles.progressText}>Question {currentQuestionIndex + 1} / {questions.length}</Text>

            <View style={styles.questionBox}>
                <Text style={styles.questionText}>{currentQuestion.questionText}</Text>
            </View>
            
            <View style={styles.optionsContainer}>
                {shuffledOptions.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.optionButton}
                        onPress={() => handleAnswer(option.originalIndex)}
                    >
                        <Text style={styles.optionText}>{option.text}</Text>
                    </TouchableOpacity>
                ))}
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
    container: {
        flex: 1, 
        padding: 16, 
        backgroundColor: "#0e1628", 
        alignItems: "center",
        justifyContent: 'center',
    },
    title: {
        position: 'absolute',
        top: 70,
        fontSize: 28,
        fontWeight: 'bold',
        color: "#FFD700",
        marginBottom: 20,
        textShadowColor: "#000",
        textShadowOffset: { width: 2, height: 2 },
        textShadowRadius: 6,
    },
    progressText: {
        fontSize: 16,
        color: "#ccc",
        marginBottom: 30,
    },
    questionBox: {
        width: '100%',
        padding: 20,
        backgroundColor: '#182847',
        borderRadius: 10,
        marginBottom: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    questionText: {
        fontSize: 18,
        color: 'white',
        textAlign: 'center',
    },
    optionsContainer: {
        width: '100%',
    },
    optionButton: {
        backgroundColor: '#27406a',
        padding: 15,
        borderRadius: 8,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    optionText: {
        color: 'white',
        fontSize: 16,
        textAlign: 'center',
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
        marginTop: 30,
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
    backButtonText: {
        color: 'white',
        fontWeight: 'bold',
    },
    backArrow: {
        position: 'absolute',
        top: 50,
        left: 16,
        zIndex: 10,
    },
});