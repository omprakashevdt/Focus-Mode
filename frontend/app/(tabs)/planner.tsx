import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card, Pill } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { useApp, Priority, Task } from "@/src/store/AppContext";
import { useTheme } from "@/src/theme/ThemeContext";
import { radius, spacing, typography } from "@/src/theme/tokens";
import { formatHuman, formatTime, todayKey, dateKey } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";

const PRIORITY_OPTIONS: { label: string; value: Priority; color: string }[] = [
  { label: "Low", value: "low", color: "#10B981" },
  { label: "Medium", value: "medium", color: "#F59E0B" },
  { label: "High", value: "high", color: "#EF4444" },
];

export default function Planner() {
  const { colors } = useTheme();
  const router = useRouter();
  const { tasks, addTask, updateTask, deleteTask, toggleTaskTimer, completeTask } = useApp();
  const params = useLocalSearchParams();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [filter, setFilter] = useState<"today" | "all" | "completed">("today");
  const [, forceTick] = useState(0);

  // re-render every second to update inline timers
  useEffect(() => {
    const interval = setInterval(() => forceTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (params.new === "1") {
      setEditing(null);
      setModalOpen(true);
      router.setParams({ new: undefined });
    }
  }, [params.new]);

  const filtered = useMemo(() => {
    let list = tasks;
    const today = todayKey();
    if (filter === "today") {
      list = list.filter((t) => !t.dueDate || dateKey(t.dueDate) === today || dateKey(t.createdAt) === today);
    } else if (filter === "completed") {
      list = list.filter((t) => t.status === "completed");
    }
    // sort: pending first, then by priority high->low
    const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
    return [...list].sort((a, b) => {
      if (a.status !== b.status) return a.status === "completed" ? 1 : -1;
      return order[a.priority] - order[b.priority];
    });
  }, [tasks, filter]);

  const completedCount = filtered.filter((t) => t.status === "completed").length;
  const progressPct = filtered.length ? Math.round((completedCount / filtered.length) * 100) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Daily Planner"
        subtitle={`${completedCount} of ${filtered.length} done · ${progressPct}%`}
        right={
          <TouchableOpacity
            testID="add-task-btn"
            onPress={() => { haptic.light(); setEditing(null); setModalOpen(true); }}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
        <View style={{ flexDirection: "row", backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4, borderWidth: 1, borderColor: colors.border }}>
          {(["today", "all", "completed"] as const).map((f) => (
            <TouchableOpacity
              key={f}
              testID={`filter-${f}`}
              onPress={() => { haptic.light(); setFilter(f); }}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: radius.pill,
                backgroundColor: filter === f ? colors.primary : "transparent",
                alignItems: "center",
              }}
            >
              <Text style={{ color: filter === f ? "#FFFFFF" : colors.textSecondary, fontSize: 13, fontWeight: "600", textTransform: "capitalize" }}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <Card style={{ marginTop: spacing.lg }}>
            <EmptyState
              icon="checkmark-done-circle-outline"
              title="No tasks here yet"
              subtitle="Tap the + button to plan your first task."
            />
          </Card>
        ) : (
          filtered.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onToggleTimer={() => { haptic.medium(); toggleTaskTimer(task.id); }}
              onComplete={() => { haptic.success(); completeTask(task.id); }}
              onEdit={() => { setEditing(task); setModalOpen(true); }}
              onDelete={() => deleteTask(task.id)}
            />
          ))
        )}
      </ScrollView>

      <TaskFormModal
        open={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
        onSave={(data) => {
          if (editing) updateTask(editing.id, data);
          else addTask(data as any);
          setModalOpen(false);
        }}
      />
    </View>
  );
}

function TaskRow({
  task,
  onToggleTimer,
  onComplete,
  onEdit,
  onDelete,
}: {
  task: Task;
  onToggleTimer: () => void;
  onComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const running = !!task.timerStartedAt;
  const liveSeconds = task.actualSeconds + (running ? Math.floor((Date.now() - (task.timerStartedAt as number)) / 1000) : 0);
  const priorityColor = PRIORITY_OPTIONS.find((p) => p.value === task.priority)?.color ?? "#10B981";
  const isDone = task.status === "completed";

  return (
    <Card
      style={{ marginTop: spacing.sm }}
      padding={spacing.md}
      testID={`task-${task.id}`}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <TouchableOpacity testID={`task-toggle-${task.id}`} onPress={onComplete} style={{ paddingTop: 2 }}>
          <Ionicons
            name={isDone ? "checkmark-circle" : "ellipse-outline"}
            size={26}
            color={isDone ? colors.primary : colors.textMuted}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onEdit} style={{ flex: 1, marginLeft: spacing.md }}>
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: 15,
              fontWeight: "700",
              textDecorationLine: isDone ? "line-through" : "none",
              opacity: isDone ? 0.55 : 1,
            }}
            numberOfLines={2}
          >
            {task.title}
          </Text>
          {task.description ? (
            <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }} numberOfLines={2}>
              {task.description}
            </Text>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: spacing.sm, flexWrap: "wrap", gap: 8 }}>
            <Pill label={task.priority.toUpperCase()} color="#FFFFFF" bg={priorityColor} />
            {task.estimatedMinutes ? (
              <View style={styles.metaPill}>
                <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
                <Text style={{ color: colors.textSecondary, fontSize: 11, marginLeft: 4 }}>{task.estimatedMinutes}m est</Text>
              </View>
            ) : null}
            <View style={styles.metaPill}>
              <Ionicons name={running ? "play-circle" : "stopwatch-outline"} size={12} color={running ? colors.primary : colors.textSecondary} />
              <Text style={{ color: running ? colors.primary : colors.textSecondary, fontSize: 11, marginLeft: 4, fontVariant: ["tabular-nums"] }}>
                {formatTime(liveSeconds)}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: "row", marginTop: spacing.md, gap: 8 }}>
        <TouchableOpacity
          testID={`task-timer-${task.id}`}
          onPress={onToggleTimer}
          disabled={isDone}
          style={{
            flex: 1,
            backgroundColor: running ? "#EF444422" : colors.primarySoft,
            paddingVertical: 10,
            borderRadius: radius.pill,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            opacity: isDone ? 0.4 : 1,
          }}
        >
          <Ionicons name={running ? "pause" : "play"} size={16} color={running ? "#EF4444" : colors.primary} />
          <Text style={{ color: running ? "#EF4444" : colors.primary, fontWeight: "700", fontSize: 13, marginLeft: 6 }}>
            {running ? "Pause" : "Start timer"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID={`task-delete-${task.id}`}
          onPress={() => {
            if (Platform.OS === "web") {
              if (typeof window !== "undefined" && window.confirm("Delete this task?")) onDelete();
            } else {
              Alert.alert("Delete task?", task.title, [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: onDelete },
              ]);
            }
          }}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surfaceAlt,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

function TaskFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Task | null;
  onClose: () => void;
  onSave: (data: Partial<Task>) => void;
}) {
  const { colors } = useTheme();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [estimate, setEstimate] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setDescription(editing?.description ?? "");
      setPriority(editing?.priority ?? "medium");
      setEstimate(editing?.estimatedMinutes ? String(editing.estimatedMinutes) : "");
    }
  }, [open, editing]);

  const submit = () => {
    if (!title.trim()) return;
    const est = parseInt(estimate, 10);
    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      estimatedMinutes: Number.isFinite(est) && est > 0 ? est : undefined,
    });
  };

  return (
    <Modal visible={open} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
        <TouchableOpacity activeOpacity={1} style={{ flex: 1 }} onPress={onClose} />
        <View style={{ backgroundColor: colors.surface, padding: spacing.lg, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingBottom: spacing.xxl + spacing.md }}>
          <View style={{ alignItems: "center", marginBottom: spacing.md }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <Text style={[typography.h3, { color: colors.textPrimary, marginBottom: spacing.md }]}>
            {editing ? "Edit task" : "New task"}
          </Text>
          <TextInput
            testID="task-title-input"
            value={title}
            onChangeText={setTitle}
            placeholder="What needs to get done?"
            placeholderTextColor={colors.textMuted}
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: colors.textPrimary,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              paddingHorizontal: spacing.md,
              paddingVertical: 12,
              backgroundColor: colors.surfaceAlt,
              marginBottom: spacing.sm,
            }}
            autoFocus
          />
          <TextInput
            testID="task-description-input"
            value={description}
            onChangeText={setDescription}
            placeholder="Description (optional)"
            placeholderTextColor={colors.textMuted}
            multiline
            style={{
              fontSize: 14,
              color: colors.textPrimary,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              paddingHorizontal: spacing.md,
              paddingVertical: 12,
              backgroundColor: colors.surfaceAlt,
              minHeight: 70,
              textAlignVertical: "top",
              marginBottom: spacing.sm,
            }}
          />
          <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "700", marginTop: 8, marginBottom: 6, letterSpacing: 0.5 }}>PRIORITY</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {PRIORITY_OPTIONS.map((p) => (
              <TouchableOpacity
                key={p.value}
                testID={`priority-${p.value}`}
                onPress={() => setPriority(p.value)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: radius.lg,
                  backgroundColor: priority === p.value ? p.color : colors.surfaceAlt,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: priority === p.value ? p.color : colors.border,
                }}
              >
                <Text style={{ color: priority === p.value ? "#FFFFFF" : colors.textPrimary, fontWeight: "700", fontSize: 13 }}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "700", marginTop: 14, marginBottom: 6, letterSpacing: 0.5 }}>ESTIMATED MINUTES</Text>
          <TextInput
            testID="task-estimate-input"
            value={estimate}
            onChangeText={setEstimate}
            placeholder="e.g. 30"
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            style={{
              fontSize: 15,
              color: colors.textPrimary,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              paddingHorizontal: spacing.md,
              paddingVertical: 12,
              backgroundColor: colors.surfaceAlt,
            }}
          />
          <View style={{ flexDirection: "row", marginTop: spacing.lg, gap: 8 }}>
            <TouchableOpacity
              testID="task-cancel-btn"
              onPress={onClose}
              style={{
                flex: 1,
                paddingVertical: 14,
                borderRadius: radius.pill,
                backgroundColor: colors.surfaceAlt,
                alignItems: "center",
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ color: colors.textPrimary, fontWeight: "700" }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="task-save-btn"
              onPress={submit}
              disabled={!title.trim()}
              style={{
                flex: 1,
                paddingVertical: 14,
                borderRadius: radius.pill,
                backgroundColor: title.trim() ? colors.primary : colors.textMuted,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{editing ? "Save" : "Create"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(127,127,127,0.10)",
  },
});
