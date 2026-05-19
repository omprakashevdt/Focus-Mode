import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card, Pill } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp, Alarm, AlarmRepeat } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { formatClock } from "@/src/lib/utils";
import { haptic } from "@/src/lib/haptics";
import { ensurePermissions, scheduleAlarm, cancelAlarm } from "@/src/lib/notifications";

const REPEAT_OPTIONS: { label: string; value: AlarmRepeat }[] = [
  { label: "Once", value: "none" },
  { label: "Daily", value: "daily" },
  { label: "Weekdays", value: "weekdays" },
  { label: "Weekends", value: "weekends" },
];

export default function AlarmScreen() {
  const { colors } = useTheme();
  const { alarms, addAlarm, updateAlarm, toggleAlarm, deleteAlarm } = useApp();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Alarm | null>(null);

  useEffect(() => {
    ensurePermissions().catch(() => {});
  }, []);

  const onSave = async (data: Omit<Alarm, "id" | "enabled"> & { enabled?: boolean }) => {
    if (editing) {
      const updated = { ...editing, ...data };
      updateAlarm(editing.id, data);
      await cancelAlarm(editing).catch(() => {});
      if (updated.enabled) await scheduleAlarm(updated).catch(() => {});
    } else {
      const created = addAlarm(data);
      if (created.enabled) await scheduleAlarm(created).catch(() => {});
    }
    setOpen(false);
  };

  const onToggle = async (alarm: Alarm) => {
    toggleAlarm(alarm.id);
    const next = { ...alarm, enabled: !alarm.enabled };
    if (next.enabled) await scheduleAlarm(next).catch(() => {});
    else await cancelAlarm(next).catch(() => {});
    haptic.light();
  };

  const onDelete = async (alarm: Alarm) => {
    deleteAlarm(alarm.id);
    await cancelAlarm(alarm).catch(() => {});
  };

  const nextAlarm = alarms.filter((a) => a.enabled).sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute))[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Alarms"
        back
        subtitle={nextAlarm ? `Next: ${formatClock(nextAlarm.hour, nextAlarm.minute)} · ${nextAlarm.title}` : "No alarms scheduled"}
        right={
          <TouchableOpacity
            testID="alarm-add-btn"
            onPress={() => { haptic.light(); setEditing(null); setOpen(true); }}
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

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
        {alarms.length === 0 ? (
          <Card style={{ marginTop: spacing.lg }}>
            <EmptyState icon="alarm-outline" title="No alarms yet" subtitle="Tap + to schedule your first alarm." />
          </Card>
        ) : (
          alarms.map((alarm) => (
            <Card key={alarm.id} style={{ marginTop: spacing.sm }} padding={spacing.md} testID={`alarm-${alarm.id}`}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => { setEditing(alarm); setOpen(true); }}>
                  <Text style={{ color: alarm.enabled ? colors.textPrimary : colors.textMuted, fontSize: 36, fontWeight: "800", fontVariant: ["tabular-nums"] }}>
                    {formatClock(alarm.hour, alarm.minute)}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>{alarm.title || "Alarm"}</Text>
                    <Pill label={REPEAT_OPTIONS.find((r) => r.value === alarm.repeat)?.label.toUpperCase() ?? alarm.repeat} />
                  </View>
                </TouchableOpacity>
                <Switch
                  testID={`alarm-toggle-${alarm.id}`}
                  value={alarm.enabled}
                  onValueChange={() => onToggle(alarm)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
              <TouchableOpacity
                testID={`alarm-delete-${alarm.id}`}
                onPress={() => {
                  if (Platform.OS === "web") {
                    if (typeof window !== "undefined" && window.confirm("Delete alarm?")) onDelete(alarm);
                  } else {
                    Alert.alert("Delete alarm?", `${formatClock(alarm.hour, alarm.minute)} · ${alarm.title}`, [
                      { text: "Cancel", style: "cancel" },
                      { text: "Delete", style: "destructive", onPress: () => onDelete(alarm) },
                    ]);
                  }
                }}
                style={{ alignSelf: "flex-end", marginTop: 6, flexDirection: "row", alignItems: "center" }}
              >
                <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                <Text style={{ color: colors.textMuted, fontSize: 12, marginLeft: 4 }}>Delete</Text>
              </TouchableOpacity>
            </Card>
          ))
        )}

        {Platform.OS === "web" ? (
          <Card style={{ marginTop: spacing.lg, backgroundColor: colors.surfaceAlt }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
              <Ionicons name="information-circle" size={18} color={colors.info} style={{ marginRight: 8 }} />
              <Text style={{ color: colors.textSecondary, fontSize: 12, flex: 1, lineHeight: 18 }}>
                On the web preview, alarms are stored but native scheduled notifications only fire on the Android app. Install on your device for full alarm support.
              </Text>
            </View>
          </Card>
        ) : null}
      </ScrollView>

      <AlarmFormModal open={open} editing={editing} onClose={() => setOpen(false)} onSave={onSave} />
    </View>
  );
}

function AlarmFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Alarm | null;
  onClose: () => void;
  onSave: (data: Omit<Alarm, "id" | "enabled"> & { enabled?: boolean }) => void;
}) {
  const { colors } = useTheme();
  const now = new Date();
  const [title, setTitle] = useState("");
  const [hour, setHour] = useState(now.getHours());
  const [minute, setMinute] = useState(now.getMinutes());
  const [repeat, setRepeat] = useState<AlarmRepeat>("none");

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setHour(editing?.hour ?? new Date().getHours());
      setMinute(editing?.minute ?? new Date().getMinutes());
      setRepeat(editing?.repeat ?? "none");
    }
  }, [open, editing]);

  const submit = () => {
    onSave({ title: title.trim() || "Alarm", hour, minute, repeat, sound: "default", enabled: true });
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
        <TouchableOpacity activeOpacity={1} style={{ flex: 1 }} onPress={onClose} />
        <View style={{ backgroundColor: colors.surface, padding: spacing.lg, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingBottom: spacing.xxl + spacing.md }}>
          <View style={{ alignItems: "center", marginBottom: spacing.md }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <Text style={[typography.h3, { color: colors.textPrimary, marginBottom: spacing.md }]}>{editing ? "Edit alarm" : "New alarm"}</Text>

          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", marginVertical: spacing.md, gap: 8 }}>
            <NumberStepper
              testID="alarm-hour"
              value={hour}
              min={0}
              max={23}
              onChange={setHour}
              label="HOUR"
              format={(v) => String(v).padStart(2, "0")}
            />
            <Text style={{ color: colors.textPrimary, fontSize: 36, fontWeight: "800" }}>:</Text>
            <NumberStepper
              testID="alarm-minute"
              value={minute}
              min={0}
              max={59}
              onChange={setMinute}
              label="MIN"
              format={(v) => String(v).padStart(2, "0")}
            />
          </View>

          <Text style={[typography.overline, { color: colors.textSecondary, marginBottom: 6 }]}>LABEL</Text>
          <TextInput
            testID="alarm-title-input"
            value={title}
            onChangeText={setTitle}
            placeholder="Alarm name"
            placeholderTextColor={colors.textMuted}
            style={{
              fontSize: 15,
              color: colors.textPrimary,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              paddingHorizontal: spacing.md,
              paddingVertical: 12,
              backgroundColor: colors.surfaceAlt,
              marginBottom: spacing.md,
            }}
          />

          <Text style={[typography.overline, { color: colors.textSecondary, marginBottom: 6 }]}>REPEAT</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {REPEAT_OPTIONS.map((r) => (
              <TouchableOpacity
                key={r.value}
                testID={`alarm-repeat-${r.value}`}
                onPress={() => setRepeat(r.value)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: radius.pill,
                  backgroundColor: repeat === r.value ? colors.primary : colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: repeat === r.value ? colors.primary : colors.border,
                }}
              >
                <Text style={{ color: repeat === r.value ? "#FFFFFF" : colors.textPrimary, fontWeight: "700", fontSize: 13 }}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: "row", marginTop: spacing.lg, gap: 8 }}>
            <TouchableOpacity
              testID="alarm-cancel-btn"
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
              testID="alarm-save-btn"
              onPress={submit}
              style={{
                flex: 1,
                paddingVertical: 14,
                borderRadius: radius.pill,
                backgroundColor: colors.primary,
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

function NumberStepper({
  value,
  min,
  max,
  onChange,
  label,
  format,
  testID,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
  format: (v: number) => string;
  testID: string;
}) {
  const { colors } = useTheme();
  const wrap = (v: number) => (v > max ? min : v < min ? max : v);
  return (
    <View style={{ alignItems: "center" }}>
      <TouchableOpacity testID={`${testID}-up`} onPress={() => onChange(wrap(value + 1))} style={{ padding: 6 }}>
        <Ionicons name="chevron-up" size={22} color={colors.textSecondary} />
      </TouchableOpacity>
      <View style={{ width: 90, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, alignItems: "center", borderWidth: 1, borderColor: colors.border }}>
        <Text style={{ color: colors.textPrimary, fontSize: 36, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{format(value)}</Text>
      </View>
      <TouchableOpacity testID={`${testID}-down`} onPress={() => onChange(wrap(value - 1))} style={{ padding: 6 }}>
        <Ionicons name="chevron-down" size={22} color={colors.textSecondary} />
      </TouchableOpacity>
      <Text style={{ color: colors.textSecondary, fontSize: 10, fontWeight: "700", letterSpacing: 1 }}>{label}</Text>
    </View>
  );
}
