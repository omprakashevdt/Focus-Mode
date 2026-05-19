import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as KeepAwake from "expo-keep-awake";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { ProgressRing } from "@/src/components/ProgressRing";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { formatTime, todayKey } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";
import { ensurePermissions, notifyNow } from "@/src/lib/notifications";

type Phase = "focus" | "short" | "long";

export default function PomodoroScreen() {
  const { colors } = useTheme();
  const { settings, logPomodoroSession, pomodoroSessions } = useApp();

  const [phase, setPhase] = useState<Phase>("focus");
  const [round, setRound] = useState(1);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // seconds within current phase
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  const phaseSeconds = useMemo(() => {
    if (phase === "focus") return settings.pomodoro.focusMinutes * 60;
    if (phase === "short") return settings.pomodoro.shortBreakMinutes * 60;
    return settings.pomodoro.longBreakMinutes * 60;
  }, [phase, settings.pomodoro]);

  const remaining = Math.max(0, phaseSeconds - elapsed);
  const progress = phaseSeconds ? elapsed / phaseSeconds : 0;

  useEffect(() => {
    ensurePermissions().catch(() => {});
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

  // Phase complete
  useEffect(() => {
    if (running && elapsed >= phaseSeconds && phaseSeconds > 0) {
      haptic.success();
      const wasFocus = phase === "focus";
      if (wasFocus) {
        logPomodoroSession({ focusSeconds: phaseSeconds, breakSeconds: 0, completed: true });
        notifyNow("Focus complete", "Time for a break ☕");
        if (round >= settings.pomodoro.rounds) {
          setPhase("long");
        } else {
          setPhase("short");
        }
      } else {
        notifyNow("Break over", "Ready for another focus round?");
        setPhase("focus");
        setRound((r) => Math.min(settings.pomodoro.rounds, r + (phase === "short" ? 1 : 0)));
        if (phase === "long") setRound(1);
      }
      setElapsed(0);
      setRunning(false);
    }
  }, [elapsed, phaseSeconds, running, phase, round, settings.pomodoro.rounds, logPomodoroSession]);

  const toggle = () => {
    haptic.medium();
    setRunning((r) => !r);
  };
  const reset = () => {
    haptic.warning();
    setElapsed(0);
    setRunning(false);
  };
  const skip = () => {
    haptic.light();
    setElapsed(phaseSeconds); // triggers phase complete on next tick
    setRunning(true);
    setTimeout(() => setRunning(false), 50);
  };

  const pomosToday = pomodoroSessions.filter((p) => p.date === todayKey() && p.completed).length;
  const phaseLabel = phase === "focus" ? "Focus" : phase === "short" ? "Short break" : "Long break";
  const phaseColor = phase === "focus" ? colors.primary : phase === "short" ? colors.info : colors.warning;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Pomodoro" back subtitle={`Round ${round} of ${settings.pomodoro.rounds}`} />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg }}>
        <View style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: phaseColor + "22", marginBottom: spacing.xl }}>
          <Text style={{ color: phaseColor, fontWeight: "700", fontSize: 13, letterSpacing: 0.5 }}>{phaseLabel.toUpperCase()}</Text>
        </View>

        <ProgressRing size={280} strokeWidth={14} progress={progress} color={phaseColor}>
          <Text style={{ color: colors.textPrimary, fontSize: 56, fontWeight: "800", fontVariant: ["tabular-nums"] }}>
            {formatTime(remaining)}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14, marginTop: 6 }}>
            {running ? "Stay focused" : "Tap start to begin"}
          </Text>
        </ProgressRing>

        {/* Rounds dots */}
        <View style={{ flexDirection: "row", gap: 8, marginTop: spacing.xl }}>
          {Array.from({ length: settings.pomodoro.rounds }).map((_, i) => (
            <View
              key={i}
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: i < round ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>

        {/* Controls */}
        <View style={{ flexDirection: "row", marginTop: spacing.xl, gap: 12, alignItems: "center" }}>
          <TouchableOpacity
            testID="pomodoro-reset"
            onPress={reset}
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: colors.surfaceAlt,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Ionicons name="refresh" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            testID="pomodoro-toggle"
            onPress={toggle}
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: colors.primary,
              shadowOpacity: 0.35,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            <Ionicons name={running ? "pause" : "play"} size={36} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            testID="pomodoro-skip"
            onPress={skip}
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: colors.surfaceAlt,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Ionicons name="play-skip-forward" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: spacing.xl }}>
          {pomosToday} pomodoro{pomosToday === 1 ? "" : "s"} today
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({});
