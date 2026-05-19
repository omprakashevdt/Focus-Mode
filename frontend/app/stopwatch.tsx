import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { formatStopwatch } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";

export default function StopwatchScreen() {
  const { colors } = useTheme();
  const { logStopwatchSession, stopwatchSessions } = useApp();
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0); // ms
  const [laps, setLaps] = useState<number[]>([]); // each lap duration in seconds
  const startRef = useRef<number | null>(null);
  const baseRef = useRef<number>(0); // ms accumulated
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (running) {
      startRef.current = Date.now();
      tickRef.current = setInterval(() => {
        setElapsedMs(baseRef.current + (Date.now() - (startRef.current as number)));
      }, 33);
    } else {
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
      if (startRef.current) {
        baseRef.current += Date.now() - startRef.current;
        startRef.current = null;
      }
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running]);

  const seconds = elapsedMs / 1000;
  const toggle = () => { haptic.medium(); setRunning((r) => !r); };
  const lap = () => {
    haptic.light();
    const prev = laps.reduce((s, x) => s + x, 0);
    const newLap = seconds - prev;
    if (newLap > 0) setLaps((arr) => [newLap, ...arr]);
  };
  const reset = () => {
    haptic.warning();
    if (seconds > 0) {
      logStopwatchSession({ totalSeconds: seconds, laps });
    }
    setRunning(false);
    setElapsedMs(0);
    baseRef.current = 0;
    startRef.current = null;
    setLaps([]);
  };

  const fastestLap = laps.length ? Math.min(...laps) : null;
  const slowestLap = laps.length > 1 ? Math.max(...laps) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Stopwatch" back subtitle={running ? "Running" : seconds > 0 ? "Paused" : "Ready"} />

      <View style={{ alignItems: "center", marginTop: spacing.xl, marginBottom: spacing.lg }}>
        <Text style={{ color: colors.textPrimary, fontSize: 64, fontWeight: "800", fontVariant: ["tabular-nums"] }}>
          {formatStopwatch(seconds)}
        </Text>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "center", gap: 16, marginVertical: spacing.lg }}>
        <TouchableOpacity
          testID="stopwatch-lap"
          onPress={lap}
          disabled={!running}
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.surfaceAlt,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: colors.border,
            opacity: running ? 1 : 0.5,
          }}
        >
          <Ionicons name="flag" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="stopwatch-toggle"
          onPress={toggle}
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: running ? "#EF4444" : colors.primary,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: running ? "#EF4444" : colors.primary,
            shadowOpacity: 0.4,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <Ionicons name={running ? "pause" : "play"} size={40} color="#FFFFFF" />
        </TouchableOpacity>
        <TouchableOpacity
          testID="stopwatch-reset"
          onPress={reset}
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.surfaceAlt,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Ionicons name="stop" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 60 }}>
        {laps.length > 0 ? (
          <Card padding={0}>
            <View style={{ padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 0.6 }}>LAP</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 0.6 }}>TIME</Text>
            </View>
            {laps.map((l, i) => {
              const isFastest = l === fastestLap && laps.length > 1;
              const isSlowest = l === slowestLap && laps.length > 1;
              const color = isFastest ? colors.success : isSlowest ? colors.error : colors.textPrimary;
              return (
                <View
                  key={i}
                  style={{ padding: spacing.md, borderBottomWidth: i === laps.length - 1 ? 0 : 1, borderBottomColor: colors.border, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
                >
                  <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600" }}>Lap {laps.length - i}</Text>
                  <Text style={{ color, fontSize: 16, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatStopwatch(l)}</Text>
                </View>
              );
            })}
          </Card>
        ) : stopwatchSessions.length > 0 ? (
          <View>
            <Text style={[typography.overline, { color: colors.textSecondary, marginBottom: spacing.sm }]}>RECENT SESSIONS</Text>
            {stopwatchSessions.slice(0, 5).map((s) => (
              <Card key={s.id} style={{ marginBottom: spacing.xs }} padding={spacing.md}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600" }}>{new Date(s.createdAt).toLocaleString()}</Text>
                  <Text style={{ color: colors.primary, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatStopwatch(s.totalSeconds)}</Text>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>{s.laps.length} lap{s.laps.length === 1 ? "" : "s"}</Text>
              </Card>
            ))}
          </View>
        ) : (
          <Card style={{ marginTop: spacing.md }}>
            <EmptyState icon="stopwatch-outline" title="Tap play to start" subtitle="Track elapsed time and split laps." />
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
