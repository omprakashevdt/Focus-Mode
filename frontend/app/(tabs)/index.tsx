import React, { useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { Card, Pill } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { ProgressRing } from "@/src/components/ProgressRing";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { formatDateLong, formatHuman, todayKey, dateKey, getDailyAnalytics, calculateStreak } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";

export default function Dashboard() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tasks, notes, pomodoroSessions, focusSessions } = useApp();

  const today = todayKey();

  const todayTasks = useMemo(
    () => tasks.filter((t) => !t.dueDate || dateKey(t.dueDate) === today || (t.createdAt && dateKey(t.createdAt) === today)),
    [tasks, today]
  );
  const completedToday = todayTasks.filter((t) => t.status === "completed").length;
  const progress = todayTasks.length ? completedToday / todayTasks.length : 0;

  const pomodorosToday = pomodoroSessions.filter((p) => p.date === today && p.completed).length;
  const focusSecondsToday = useMemo(() => {
    const pomo = pomodoroSessions.filter((p) => p.date === today && p.completed).reduce((s, p) => s + p.focusSeconds, 0);
    const fs = focusSessions.filter((f) => dateKey(f.createdAt) === today && f.completed).reduce((s, f) => s + f.durationSeconds, 0);
    return pomo + fs;
  }, [pomodoroSessions, focusSessions, today]);

  const daily = useMemo(() => getDailyAnalytics(tasks, pomodoroSessions, focusSessions, 30), [tasks, pomodoroSessions, focusSessions]);
  const streak = useMemo(() => calculateStreak(daily), [daily]);

  const recentTasks = todayTasks.slice(0, 3);
  const recentNotes = notes.slice(0, 2);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 100, paddingTop: insets.top + spacing.md }}
      showsVerticalScrollIndicator={false}
    >
      {/* Greeting */}
      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.lg }}>
        <Text style={[typography.overline, { color: colors.primary }]}>{formatDateLong()}</Text>
        <Text style={[typography.h1, { color: colors.textPrimary, marginTop: 4 }]}>
          {greetingByHour()}
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
          {todayTasks.length === 0
            ? "Ready to plan your day? Add a task to begin."
            : completedToday === todayTasks.length
            ? "You crushed every task today. Beautiful work."
            : `${todayTasks.length - completedToday} task${todayTasks.length - completedToday === 1 ? "" : "s"} to go.`}
        </Text>
      </View>

      {/* Hero metric: progress ring + streak */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <Card padding={spacing.lg}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <ProgressRing
              size={120}
              strokeWidth={10}
              progress={progress}
            >
              <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "800" }}>
                {Math.round(progress * 100)}%
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 2 }}>today</Text>
            </ProgressRing>
            <View style={{ flex: 1, marginLeft: spacing.lg }}>
              <Pill label={`STREAK · ${streak.current} ${streak.current === 1 ? "day" : "days"}`} />
              <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.sm }]}>
                {completedToday} / {todayTasks.length || 0}
              </Text>
              <Text style={[typography.small, { color: colors.textSecondary }]}>
                tasks completed
              </Text>
              <View style={{ flexDirection: "row", marginTop: spacing.md, gap: spacing.lg }}>
                <MiniStat icon="flame" label="Longest" value={`${streak.longest}d`} />
                <MiniStat icon="timer-outline" label="Focus" value={formatHuman(focusSecondsToday)} />
              </View>
            </View>
          </View>
        </Card>
      </View>

      {/* Quick stats grid */}
      <View style={{ flexDirection: "row", paddingHorizontal: spacing.lg, marginTop: spacing.md, gap: spacing.md }}>
        <StatCard
          icon="flash"
          label="Pomodoros"
          value={String(pomodorosToday)}
          accent={colors.primary}
          testID="stat-pomodoros"
        />
        <StatCard
          icon="moon"
          label="Focus today"
          value={formatHuman(focusSecondsToday)}
          accent={colors.info}
          testID="stat-focus"
        />
      </View>

      {/* Quick actions */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <Text style={[typography.h3, { color: colors.textPrimary, marginBottom: spacing.md }]}>Quick actions</Text>
        <View style={styles.actionGrid}>
          <ActionTile
            icon="add-circle"
            label="Add Task"
            onPress={() => { haptic.light(); router.push("/(tabs)/planner?new=1"); }}
            testID="quick-add-task"
          />
          <ActionTile
            icon="hourglass"
            label="Pomodoro"
            onPress={() => { haptic.light(); router.push("/pomodoro"); }}
            testID="quick-pomodoro"
          />
          <ActionTile
            icon="leaf"
            label="Focus Mode"
            onPress={() => { haptic.medium(); router.push("/focus"); }}
            testID="quick-focus"
          />
          <ActionTile
            icon="document-text"
            label="Add Note"
            onPress={() => { haptic.light(); router.push("/(tabs)/notes?new=1"); }}
            testID="quick-add-note"
          />
          <ActionTile
            icon="alarm"
            label="Alarm"
            onPress={() => { haptic.light(); router.push("/alarm"); }}
            testID="quick-alarm"
          />
          <ActionTile
            icon="stopwatch"
            label="Stopwatch"
            onPress={() => { haptic.light(); router.push("/stopwatch"); }}
            testID="quick-stopwatch"
          />
          <ActionTile
            icon="analytics"
            label="Analytics"
            onPress={() => { haptic.light(); router.push("/analytics"); }}
            testID="quick-analytics"
          />
          <ActionTile
            icon="checkmark-done"
            label="Todos"
            onPress={() => { haptic.light(); router.push("/(tabs)/todo"); }}
            testID="quick-todos"
          />
        </View>
      </View>

      {/* Today's tasks */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>Today's tasks</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/planner")} testID="see-all-tasks">
            <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>See all</Text>
          </TouchableOpacity>
        </View>
        {recentTasks.length === 0 ? (
          <Card>
            <EmptyState icon="leaf-outline" title="No tasks yet" subtitle="Plan your day from the Planner tab." />
          </Card>
        ) : (
          recentTasks.map((t) => (
            <Card key={t.id} style={{ marginTop: spacing.sm }} padding={spacing.md} testID={`dashboard-task-${t.id}`}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons
                  name={t.status === "completed" ? "checkmark-circle" : "ellipse-outline"}
                  size={22}
                  color={t.status === "completed" ? colors.primary : colors.textMuted}
                />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontSize: 15,
                      fontWeight: "600",
                      textDecorationLine: t.status === "completed" ? "line-through" : "none",
                      opacity: t.status === "completed" ? 0.6 : 1,
                    }}
                    numberOfLines={1}
                  >
                    {t.title}
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                    {t.priority.toUpperCase()} · {t.estimatedMinutes ? `${t.estimatedMinutes}m est` : "no estimate"}
                  </Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </View>

      {/* Recent notes */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>Recent notes</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/notes")} testID="see-all-notes">
            <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>See all</Text>
          </TouchableOpacity>
        </View>
        {recentNotes.length === 0 ? (
          <Card>
            <EmptyState icon="document-text-outline" title="Your notes will appear here" subtitle="Capture ideas, plans, and reflections." />
          </Card>
        ) : (
          recentNotes.map((n) => (
            <Card key={n.id} style={{ marginTop: spacing.sm }} padding={spacing.md} testID={`dashboard-note-${n.id}`}>
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700" }} numberOfLines={1}>
                    {n.title || "Untitled"}
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }} numberOfLines={2}>
                    {n.content}
                  </Text>
                </View>
                {n.pinned ? <Ionicons name="bookmark" size={16} color={colors.primary} /> : null}
              </View>
            </Card>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function greetingByHour() {
  const h = new Date().getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

function MiniStat({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Ionicons name={icon} size={14} color={colors.primary} />
        <Text style={{ color: colors.textSecondary, fontSize: 11, marginLeft: 4 }}>{label}</Text>
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", marginTop: 2 }}>{value}</Text>
    </View>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
  testID,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  accent: string;
  testID?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        flex: 1,
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: accent + "22",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: spacing.sm, fontWeight: "600", letterSpacing: 0.4 }}>
        {label.toUpperCase()}
      </Text>
      <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: "800", marginTop: 2 }}>{value}</Text>
    </View>
  );
}

function ActionTile({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      style={{
        width: "23%",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 60,
          height: 60,
          borderRadius: 18,
          backgroundColor: colors.primarySoft,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 6,
        }}
      >
        <Ionicons name={icon} size={26} color={colors.primary} />
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 11, fontWeight: "600", textAlign: "center" }} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 16,
    columnGap: 8,
    justifyContent: "space-between",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
});
