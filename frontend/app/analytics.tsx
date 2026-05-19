import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { BarChart, PieChart, LineChart } from "@/src/components/Charts";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { dayLabel, formatHuman, getDailyAnalytics, calculateStreak, shortMonth } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";

type Range = "week" | "month" | "quarter" | "year";

const RANGE_DAYS: Record<Range, number> = { week: 7, month: 30, quarter: 90, year: 365 };

export default function AnalyticsScreen() {
  const { colors } = useTheme();
  const { tasks, todos, pomodoroSessions, focusSessions } = useApp();
  const [range, setRange] = useState<Range>("week");

  const daily = useMemo(
    () => getDailyAnalytics(tasks, pomodoroSessions, focusSessions, RANGE_DAYS[range]),
    [tasks, pomodoroSessions, focusSessions, range]
  );

  const streak = useMemo(() => calculateStreak(daily), [daily]);

  const completedTotal = useMemo(() => daily.reduce((s, d) => s + d.completedTasks, 0), [daily]);
  const pomoTotal = useMemo(() => daily.reduce((s, d) => s + d.pomodoroCount, 0), [daily]);
  const focusTotal = useMemo(() => daily.reduce((s, d) => s + d.focusSeconds, 0), [daily]);
  const activeDays = daily.filter((d) => d.completedTasks > 0 || d.pomodoroCount > 0).length;
  const consistency = daily.length ? Math.round((activeDays / daily.length) * 100) : 0;
  const productivityScore = Math.min(
    100,
    Math.round(consistency * 0.5 + Math.min(50, pomoTotal * 2))
  );

  const pendingTasks = tasks.filter((t) => t.status !== "completed").length;
  const completedTasksAll = tasks.filter((t) => t.status === "completed").length;

  // Build chart datasets
  const barTasks = useMemo(() => {
    const slice = daily.slice(-Math.min(daily.length, 7));
    return slice.map((d) => ({ label: dayLabel(d.date), value: d.completedTasks }));
  }, [daily]);

  const barFocus = useMemo(() => {
    const slice = daily.slice(-Math.min(daily.length, 7));
    return slice.map((d) => ({ label: dayLabel(d.date), value: Math.round(d.focusSeconds / 60) })); // minutes
  }, [daily]);

  const lineStreak = useMemo(() => {
    // Cumulative active days over time
    let count = 0;
    return daily.map((d) => {
      const active = d.completedTasks > 0 || d.pomodoroCount > 0;
      if (active) count += 1;
      else count = 0;
      return { label: range === "week" ? dayLabel(d.date) : shortMonth(d.date), value: count };
    }).filter((_, i, arr) => range === "week" || i % Math.ceil(arr.length / 8) === 0 || i === arr.length - 1);
  }, [daily, range]);

  const pieTasks = [
    { label: "Completed", value: completedTasksAll, color: colors.primary },
    { label: "Pending", value: pendingTasks, color: colors.warning },
  ];

  // Pie of focus time by source (pomodoro vs focus sessions)
  const pomoFocusSeconds = pomodoroSessions.filter((p) => p.completed).reduce((s, p) => s + p.focusSeconds, 0);
  const standaloneFocusSeconds = focusSessions.filter((f) => f.completed).reduce((s, f) => s + f.durationSeconds, 0);
  const pieFocus = [
    { label: "Pomodoro", value: pomoFocusSeconds, color: colors.primary },
    { label: "Focus Mode", value: standaloneFocusSeconds, color: colors.info },
  ];

  const hasAnyData = tasks.length || todos.length || pomodoroSessions.length || focusSessions.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Analytics" back subtitle="Your productivity at a glance" />

      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
        <View style={{ flexDirection: "row", backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4, borderWidth: 1, borderColor: colors.border }}>
          {(Object.keys(RANGE_DAYS) as Range[]).map((r) => (
            <TouchableOpacity
              key={r}
              testID={`range-${r}`}
              onPress={() => { haptic.light(); setRange(r); }}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: radius.pill,
                backgroundColor: range === r ? colors.primary : "transparent",
                alignItems: "center",
              }}
            >
              <Text style={{ color: range === r ? "#FFFFFF" : colors.textSecondary, fontSize: 12, fontWeight: "700", textTransform: "capitalize" }}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
        {!hasAnyData ? (
          <Card style={{ marginTop: spacing.md }}>
            <EmptyState icon="analytics-outline" title="No data yet" subtitle="Complete tasks or run pomodoros to unlock insights." />
          </Card>
        ) : (
          <>
            {/* Top KPIs */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Kpi label="Productivity score" value={`${productivityScore}`} accent={colors.primary} icon="trending-up" />
              <Kpi label="Consistency" value={`${consistency}%`} accent={colors.info} icon="pulse" />
              <Kpi label="Current streak" value={`${streak.current}d`} accent={colors.warning} icon="flame" />
              <Kpi label="Longest streak" value={`${streak.longest}d`} accent={colors.success} icon="ribbon" />
              <Kpi label="Total focus" value={formatHuman(focusTotal)} accent={colors.primary} icon="timer" />
              <Kpi label="Pomodoros" value={`${pomoTotal}`} accent={colors.accent} icon="hourglass" />
              <Kpi label="Tasks done" value={`${completedTotal}`} accent={colors.primary} icon="checkmark-done" />
              <Kpi label="Missed days" value={`${streak.missedDays}`} accent={colors.error} icon="close-circle" />
            </View>

            <Card style={{ marginTop: spacing.lg }} testID="chart-bar-tasks">
              <Text style={[typography.h4, { color: colors.textPrimary }]}>Tasks completed</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: spacing.sm }}>Last 7 days</Text>
              <BarChart data={barTasks} color={colors.primary} />
            </Card>

            <Card style={{ marginTop: spacing.md }} testID="chart-bar-focus">
              <Text style={[typography.h4, { color: colors.textPrimary }]}>Focus time</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: spacing.sm }}>Minutes per day</Text>
              <BarChart data={barFocus} color={colors.info} formatValue={(v) => `${v}m`} />
            </Card>

            <Card style={{ marginTop: spacing.md }} testID="chart-pie-tasks">
              <Text style={[typography.h4, { color: colors.textPrimary, marginBottom: spacing.sm }]}>Task status</Text>
              <PieChart data={pieTasks} />
            </Card>

            <Card style={{ marginTop: spacing.md }} testID="chart-pie-focus">
              <Text style={[typography.h4, { color: colors.textPrimary, marginBottom: spacing.sm }]}>Focus source</Text>
              <PieChart data={pieFocus} />
            </Card>

            <Card style={{ marginTop: spacing.md }} testID="chart-line-streak">
              <Text style={[typography.h4, { color: colors.textPrimary }]}>Streak over time</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: spacing.sm }}>
                Active days in a row
              </Text>
              <LineChart data={lineStreak} color={colors.primary} />
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Kpi({ label, value, accent, icon }: { label: string; value: string; accent: string; icon: keyof typeof Ionicons.glyphMap }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: "48%",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.xl,
        padding: spacing.md,
      }}
    >
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: accent + "22", alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icon} size={16} color={accent} />
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 0.4, marginTop: 8 }}>{label.toUpperCase()}</Text>
      <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "800", marginTop: 2 }}>{value}</Text>
    </View>
  );
}
