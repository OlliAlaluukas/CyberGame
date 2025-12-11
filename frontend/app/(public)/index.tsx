import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context';


interface AccordionItemProps {
    title: string;
    children: React.ReactNode;
}

const AccordionItem: React.FC<AccordionItemProps> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <View style={styles.section}>
            <TouchableOpacity onPress={() => setIsOpen(!isOpen)} style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{title}</Text>
                <Text style={styles.indicator}>{isOpen ? '▲' : '▼'}</Text> 
            </TouchableOpacity>

            {isOpen && (
                <View style={styles.sectionContentWrapper}>
                    {children}
                </View>
            )}
        </View>
    );
};

export default function InfoScreen() {
  const insets = useSafeAreaInsets();

    return (
      <ImageBackground 
        source={require("@/assets/images/blue-background.avif")}
        style={styles.background}
      >
        <View style={[
            styles.contentArea, 
            { paddingTop: insets.top, paddingBottom: insets.bottom } 
        ]}>
            <ScrollView contentContainerStyle={styles.container}>

                <Text style={styles.title}>CyberGame</Text>

                <AccordionItem title="🎯 Our Mission">
                    <View style={styles.sectionContentWrapper}>
                      <Text style={styles.sectionContent}>
                          The primary goal of CyberGame is to 
                          <Text style={styles.boldText}> raise awareness and sensitivity </Text>
                          regarding the most common threats in the field of cybersecurity. By exploring different themed areas and completing fun challenges, you will learn to protect your personal data and digital identity from sophisticated attacks.
                      </Text>

                      <Text style={styles.sectionContent}>
                          <Text style={styles.boldText}>Play, learn, and secure your future!</Text>
                      </Text>

                  </View>
                </AccordionItem>

                <AccordionItem title="🚀 Version & Status">
                    <Text style={styles.sectionContent}>
                        <Text style={styles.label}>Version:</Text> 1.0.0
                    </Text>
                    <Text style={styles.sectionContent}>
                        <Text style={styles.label}>Last Update:</Text> December 2025
                    </Text>
                    <Text style={styles.sectionContent}>
                        <Text style={styles.label}>Tech Stack:</Text> React Native (Expo) & Firebase
                    </Text>
                </AccordionItem>

                <AccordionItem title="👥 Credits">
                    <View style={styles.creditItem}>
                        <Text style={styles.label}>Giada Galdiolo</Text>
                    </View>
                    <View style={styles.creditItem}>
                        <Text style={styles.label}>Akseli kinnunen</Text>
                    </View>
                    <View style={styles.creditItem}>
                        <Text style={styles.label}>Olli Alaluukas</Text>
                    </View>
                </AccordionItem>

            </ScrollView>
          </View>
      </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
      flex: 1,
    },
    contentArea: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    safeArea: {
      flex: 1,
      backgroundColor: 'transparent', 
    },
    container: {
      padding: 20,
      alignItems: 'center',
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#FFD700',
      marginBottom: 30,
      textAlign: 'center',
    },
    section: {
      width: '100%',
      marginBottom: 10, 
      borderRadius: 10,
      backgroundColor: '#1a2647',
      borderWidth: 1,
      borderColor: '#00d4ff',
      overflow: 'hidden', 
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 15,
      backgroundColor: '#1a2647', 
      borderBottomWidth: 0, 
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#fff',
    },
    indicator: {
      fontSize: 18,
      color: '#FFD700', 
    },
    sectionContentWrapper: {
      padding: 15,
      paddingTop: 5,
      backgroundColor: 'rgba(26, 38, 71, 0.8)', 
    },
    sectionContent: {
      fontSize: 16,
      color: '#ccc',
      lineHeight: 24,
      marginBottom: 5,
    },
    boldText: {
      fontWeight: 'bold', 
      color: '#fff', 
    },
    label: {
      fontWeight: 'bold',
      color: '#FFD700',
    },
    creditItem: {
      marginBottom: 4,
      paddingLeft: 10,
    },
    footerText: {
      marginTop: 20,
      fontSize: 12,
      color: '#888',
      textAlign: 'center',
      paddingBottom: 20, 
    }
});