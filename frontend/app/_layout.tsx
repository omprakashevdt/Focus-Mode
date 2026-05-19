import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, useTheme } from "@/src/theme/ThemeContext";
import { AppProvider } from "@/src/store/AppContext";

function StackWithTheme() {
  const { colors, mode } = useTheme();
  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="pomodoro" options={{ presentation: "card" }} />
        <Stack.Screen name="alarm" options={{ presentation: "card" }} />
        <Stack.Screen name="stopwatch" options={{ presentation: "card" }} />
        <Stack.Screen name="analytics" options={{ presentation: "card" }} />
        <Stack.Screen name="focus" options={{ presentation: "fullScreenModal", animation: "fade" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppProvider>
            <StackWithTheme />
          </AppProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
