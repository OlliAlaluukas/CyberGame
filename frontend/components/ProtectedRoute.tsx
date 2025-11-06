import React from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  //  Run this every time the screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      if (!loading && !user) {
        router.replace("/login");
      }
    }, [loading, user])
  );

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#0e1628",
        }}
      >
        <ActivityIndicator size="large" color="#00d4ff" />
      </View>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
