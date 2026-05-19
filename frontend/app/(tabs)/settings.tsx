import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Switch, Alert, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card } from "@/src/components/Card";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { haptic } from "@/src/lib/haptics";

export default function SettingsScreen() {
  const { colors, preference, setPreference } = useTheme();
  const { settings, updateSettings, updatePomodoroSettings, clearAllData, tasks, todos, notes, alarms, pomodoroSessions } = useApp();

  const adjustPomo = (key: "focusMinutes" | "shortBreakMinutes" | "longBreakMinutes" | "rounds", delta: number) => {
    const next = { ...settings.pomodoro, [key]: Math.max(1, settings.pomodoro[key] + delta) };
    updatePomodoroSettings(next);
    haptic.light();
  };

  const handleClear = () => {
    const run = () => { clearAllData(); haptic.warning(); };
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("This deletes all tasks, todos, notes, alarms, and stats. Continue?")) run();
    } else {
      Alert.alert("Clear all data?", "This deletes all tasks, todos, notes, alarms, and stats.", [
        { text: "Cancel", style: "cancel" },
        { text: "Clear", style: "destructive", onPress: run },
      ]);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Settings" subtitle="Personalize FocusFlow" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Appearance */}
        <Text style={[typography.overline, { color: colors.textSecondary, marginTop: spacing.sm, marginBottom: spacing.sm }]}>APPEARANCE</Text>
        <Card padding={spacing.md}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["system", "light", "dark"] as const).map((p) => (
              <TouchableOpacity
                key={p}
                testID={`theme-${p}`}
                onPress={() => { haptic.light(); setPreference(p); }}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: radius.lg,
                  backgroundColor: preference === p ? colors.primary : colors.surfaceAlt,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: preference === p ? colors.primary : colors.border,
                }}
              >
                <Ionicons
                  name={p === "system" ? "phone-portrait-outline" : p === "light" ? "sunny-outline" : "moon-outline"}
                  size={18}
                  color={preference === p ? "#FFFFFF" : colors.textPrimary}
                />
                <Text style={{ marginTop: 4, color: preference === p ? "#FFFFFF" : colors.textPrimary, fontWeight: "700", fontSize: 12, textTransform: "capitalize" }}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Pomodoro defaults */}
        <Text style={[typography.overline, { color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>POMODORO DEFAULTS</Text>
        <Card padding={spacing.md}>
          <DurationRow label="Focus" value={`${settings.pomodoro.focusMinutes} min`} onMinus={() => adjustPomo("focusMinutes", -5)} onPlus={() => adjustPomo("focusMinutes", 5)} testIDBase="focus-mins" />
          <Divider />
          <DurationRow label="Short break" value={`${settings.pomodoro.shortBreakMinutes} min`} onMinus={() => adjustPomo("shortBreakMinutes", -1)} onPlus={() => adjustPomo("shortBreakMinutes", 1)} testIDBase="short-break" />
          <Divider />
          <DurationRow label="Long break" value={`${settings.pomodoro.longBreakMinutes} min`} onMinus={() => adjustPomo("longBreakMinutes", -5)} onPlus={() => adjustPomo("longBreakMinutes", 5)} testIDBase="long-break" />
          <Divider />
          <DurationRow label="Rounds" value={String(settings.pomodoro.rounds)} onMinus={() => adjustPomo("rounds", -1)} onPlus={() => adjustPomo("rounds", 1)} testIDBase="rounds" />
        </Card>

        {/* Toggles */}
        <Text style={[typography.overline, { color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>PREFERENCES</Text>
        <Card padding={0}>
          <ToggleRow label="Notifications" value={settings.notificationsEnabled} onValueChange={(v) => updateSettings({ notificationsEnabled: v })} testID="toggle-notifications" />
          <Divider />
          <ToggleRow label="Haptics" value={settings.hapticsEnabled} onValueChange={(v) => updateSettings({ hapticsEnabled: v })} testID="toggle-haptics" />
          <Divider />
          <ToggleRow label="Sound" value={settings.soundEnabled} onValueChange={(v) => updateSettings({ soundEnabled: v })} testID="toggle-sound" />
        </Card>

        {/* Data overview */}
        <Text style={[typography.overline, { color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>YOUR DATA</Text>
        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap" }}>
            <DataStat label="Tasks" value={tasks.length} />
            <DataStat label="Todos" value={todos.length} />
            <DataStat label="Notes" value={notes.length} />
            <DataStat label="Alarms" value={alarms.length} />
            <DataStat label="Pomodoros" value={pomodoroSessions.length} />
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: spacing.md }}>
            FocusFlow stores everything locally on your device. Cloud sync coming soon.
          </Text>
        </Card>

        <TouchableOpacity
          testID="clear-data-btn"
          onPress={handleClear}
          style={{
            marginTop: spacing.lg,
            backgroundColor: colors.error + "18",
            paddingVertical: 14,
            borderRadius: radius.pill,
            alignItems: "center",
          }}
        >
          <Text style={{ color: colors.error, fontWeight: "700", fontSize: 14 }}>Clear all data</Text>
        </TouchableOpacity>

        <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: "center", marginTop: spacing.xl }}>
          FocusFlow v1.0 · Crafted with focus.
        </Text>
      </ScrollView>
    </View>
  );
}

function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.sm }} />;
}

function DurationRow({ label, value, onMinus, onPlus, testIDBase }: { label: string; value: string; onMinus: () => void; onPlus: () => void; testIDBase: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 6 }}>
      <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600" }}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TouchableOpacity testID={`${testIDBase}-minus`} onPress={onMinus} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border }}>
          <Ionicons name="remove" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700", marginHorizontal: 16, minWidth: 56, textAlign: "center" }}>{value}</Text>
        <TouchableOpacity testID={`${testIDBase}-plus`} onPress={onPlus} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="add" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function ToggleRow({ label, value, onValueChange, testID }: { label: string; value: boolean; onValueChange: (v: boolean) => void; testID: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: spacing.md }}>
      <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600" }}>{label}</Text>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function DataStat({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: "33%", paddingVertical: spacing.xs }}>
      <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "800" }}>{value}</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "600", letterSpacing: 0.4 }}>{label.toUpperCase()}</Text>
    </View>
  );
}
