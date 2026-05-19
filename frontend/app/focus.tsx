import React, { useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform, ImageBackground, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as KeepAwake from "expo-keep-awake";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { spacing, radius } from "@/src/theme/tokens";
import { formatTime, pad } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";
import { ensurePermissions, notifyNow } from "@/src/lib/notifications";

const FOCUS_BG = "https://static.prod-images.emergentagent.com/jobs/76470e37-03c3-4bac-99fb-1d9a589b192c/images/1e83e59f4647c62d8ad5ead48d0fdb925415f19141ff9c1cace48da8305fa06d.png";

const PRESETS = [
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "45 min", minutes: 45 },
  { label: "60 min", minutes: 60 },
  { label: "90 min", minutes: 90 },
];

export default function FocusScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { logFocusSession } = useApp();
  const [running, setRunning] = useState(false);
  const [duration, setDuration] = useState(30 * 60); // seconds
  const [elapsed, setElapsed] = useState(0);
  const [now, setNow] = useState(new Date());
  const startedAtRef = useRef<string | null>(null);
  const tickRef = useRef<NodeJS.Timeout | null>(null);
  const clockRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    ensurePermissions().catch(() => {});
    clockRef.current = setInterval(() => setNow(new Date()), 1000);
    return () => {
      if (clockRef.current) clearInterval(clockRef.current);
    };
  }, []);

  useEffect(() => {
    if (running) {
      if (Platform.OS !== "web") KeepAwake.activateKeepAwakeAsync().catch(() => {});
      tickRef.current = setInterval(() => {
        setElapsed((e) => e + 1);
      }, 1000);
    } else {
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
      if (Platform.OS !== "web") KeepAwake.deactivateKeepAwake().catch(() => {});
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running]);

  // Complete
  useEffect(() => {
    if (running && elapsed >= duration && duration > 0) {
      finish(true);
    }
  }, [elapsed, duration, running]);

  const start = () => {
    haptic.medium();
    setElapsed(0);
    startedAtRef.current = new Date().toISOString();
    setRunning(true);
  };

  const finish = (completed: boolean) => {
    setRunning(false);
    if (startedAtRef.current) {
      logFocusSession({
        startTime: startedAtRef.current,
        endTime: new Date().toISOString(),
        durationSeconds: elapsed,
        completed,
      });
    }
    if (completed) {
      haptic.success();
      notifyNow("Focus complete", "Great session. Take a breath.");
    } else {
      haptic.warning();
    }
    startedAtRef.current = null;
  };

  const exit = () => {
    if (running) {
      const stopAndExit = () => { finish(false); router.back(); };
      if (Platform.OS === "web") {
        if (typeof window !== "undefined" && window.confirm("End focus session early?")) stopAndExit();
      } else {
        Alert.alert("End focus session?", "Your session will be logged as incomplete.", [
          { text: "Stay focused", style: "cancel" },
          { text: "End now", style: "destructive", onPress: stopAndExit },
        ]);
      }
    } else {
      router.back();
    }
  };

  const remaining = Math.max(0, duration - elapsed);

  if (!running) {
    // Pre-session screen
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg, paddingTop: 80, paddingBottom: 40 }}>
        <TouchableOpacity testID="focus-close-btn" onPress={() => router.back()} style={{ position: "absolute", top: 50, right: 20, zIndex: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border }}>
          <Ionicons name="close" size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={{ flex: 1, justifyContent: "center" }}>
          <View style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.primarySoft, alignSelf: "flex-start", marginBottom: spacing.md }}>
            <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 11, letterSpacing: 1 }}>FOCUS MODE</Text>
          </View>
          <Text style={{ color: colors.textPrimary, fontSize: 36, fontWeight: "800", letterSpacing: -0.5 }}>Enter deep work</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 15, lineHeight: 22, marginTop: 8 }}>
            A distraction-free space. Lock in for a session and the timer takes over your screen.
          </Text>

          <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginTop: spacing.xl, marginBottom: spacing.sm }}>
            DURATION
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {PRESETS.map((p) => (
              <TouchableOpacity
                key={p.label}
                testID={`focus-preset-${p.minutes}`}
                onPress={() => { haptic.light(); setDuration(p.minutes * 60); }}
                style={{
                  paddingHorizontal: 18,
                  paddingVertical: 12,
                  borderRadius: radius.pill,
                  backgroundColor: duration === p.minutes * 60 ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: duration === p.minutes * 60 ? colors.primary : colors.border,
                }}
              >
                <Text style={{ color: duration === p.minutes * 60 ? "#FFFFFF" : colors.textPrimary, fontWeight: "700", fontSize: 14 }}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ marginTop: spacing.xl, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: spacing.xs }}>
              <Ionicons name="information-circle" size={16} color={colors.info} />
              <Text style={{ color: colors.textPrimary, fontWeight: "700", fontSize: 13, marginLeft: 6 }}>About Focus Mode</Text>
            </View>
            <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18 }}>
              FocusFlow shows a full-screen focus session and silences in-app distractions. For system-wide blocking, enable Do Not Disturb on your device before starting.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          testID="focus-start-btn"
          onPress={start}
          style={{
            backgroundColor: colors.primary,
            paddingVertical: 18,
            borderRadius: radius.pill,
            alignItems: "center",
            shadowColor: colors.primary,
            shadowOpacity: 0.3,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 8 },
            elevation: 6,
          }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 16, letterSpacing: 0.4 }}>
            START · {Math.round(duration / 60)} MIN
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Active session — immersive lock screen
  return (
    <ImageBackground source={{ uri: FOCUS_BG }} style={{ flex: 1, backgroundColor: "#001b14" }} imageStyle={{ opacity: 0.35 }}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,16,12,0.55)" }]} />
      <View style={{ flex: 1, paddingHorizontal: spacing.lg, paddingTop: 80, paddingBottom: 60, alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, letterSpacing: 2, fontWeight: "700" }}>FOCUS SESSION</Text>
          <Text style={{ color: "#FFFFFF", fontSize: 72, fontWeight: "800", marginTop: 8, fontVariant: ["tabular-nums"] }}>
            {pad(now.getHours())}:{pad(now.getMinutes())}
          </Text>
          <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 14, marginTop: 4 }}>
            {now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </Text>
        </View>

        <View style={{ alignItems: "center" }}>
          <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, letterSpacing: 0.5 }}>Remaining</Text>
          <Text style={{ color: "#FFFFFF", fontSize: 56, fontWeight: "800", marginTop: 4, fontVariant: ["tabular-nums"] }}>
            {formatTime(remaining)}
          </Text>
          <View style={{ width: 280, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.18)", marginTop: spacing.md, overflow: "hidden" }}>
            <View
              style={{
                width: `${Math.min(100, (elapsed / duration) * 100)}%`,
                height: "100%",
                backgroundColor: "#50C878",
                borderRadius: 3,
              }}
            />
          </View>
          <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: spacing.md, textAlign: "center", maxWidth: 280 }}>
            Stay present. Notifications inside FocusFlow are silenced. Enable system Do Not Disturb for full coverage.
          </Text>
        </View>

        <TouchableOpacity
          testID="focus-exit-btn"
          onPress={exit}
          style={{
            backgroundColor: "rgba(255,255,255,0.12)",
            paddingHorizontal: 24,
            paddingVertical: 14,
            borderRadius: radius.pill,
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.25)",
          }}
        >
          <Ionicons name="exit-outline" size={18} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontWeight: "700", marginLeft: 8 }}>End session</Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
}
