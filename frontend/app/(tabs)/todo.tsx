import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card, Pill } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { haptic } from "@/src/lib/haptics";

const DEFAULT_CATEGORIES = ["All", "Personal", "Work", "Errands", "Other"];

export default function TodoScreen() {
  const { colors } = useTheme();
  const { todos, addTodo, toggleTodo, deleteTodo, updateTodo } = useApp();
  const [input, setInput] = useState("");
  const [category, setCategory] = useState("Personal");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let list = todos;
    if (filter !== "All") list = list.filter((t) => (t.category ?? "Personal") === filter);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(s));
    }
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [todos, filter, search]);

  const handleAdd = () => {
    if (!input.trim()) return;
    addTodo({ title: input.trim(), category });
    setInput("");
    haptic.success();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScreenHeader title="Todos" subtitle={`${todos.filter((t) => !t.completed).length} open · ${todos.length} total`} />

      <View style={{ paddingHorizontal: spacing.lg }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.surface,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: spacing.md,
            marginBottom: spacing.sm,
          }}
        >
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            testID="todo-search-input"
            value={search}
            onChangeText={setSearch}
            placeholder="Search todos"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, color: colors.textPrimary, paddingHorizontal: 8, paddingVertical: 10, fontSize: 14 }}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, gap: 8 }}
      >
        {DEFAULT_CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            testID={`todo-cat-${c}`}
            onPress={() => { haptic.light(); setFilter(c); }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: radius.pill,
              backgroundColor: filter === c ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: filter === c ? colors.primary : colors.border,
            }}
          >
            <Text style={{ color: filter === c ? "#FFFFFF" : colors.textPrimary, fontSize: 13, fontWeight: "600" }}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 180 }}
        keyboardShouldPersistTaps="handled"
      >
        {filtered.length === 0 ? (
          <Card style={{ marginTop: spacing.lg }}>
            <EmptyState icon="checkbox-outline" title="No todos yet" subtitle="Quickly capture small tasks and tick them off." />
          </Card>
        ) : (
          filtered.map((todo) => (
            <Card key={todo.id} style={{ marginTop: spacing.xs }} padding={spacing.md} testID={`todo-${todo.id}`}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TouchableOpacity
                  testID={`todo-toggle-${todo.id}`}
                  onPress={() => { haptic.success(); toggleTodo(todo.id); }}
                  style={{ paddingRight: spacing.md }}
                >
                  <Ionicons name={todo.completed ? "checkmark-circle" : "ellipse-outline"} size={24} color={todo.completed ? colors.primary : colors.textMuted} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontSize: 15,
                      fontWeight: "600",
                      textDecorationLine: todo.completed ? "line-through" : "none",
                      opacity: todo.completed ? 0.55 : 1,
                    }}
                    numberOfLines={2}
                  >
                    {todo.title}
                  </Text>
                  {todo.category ? <Pill label={todo.category} /> : null}
                </View>
                <TouchableOpacity
                  testID={`todo-delete-${todo.id}`}
                  onPress={() => {
                    if (Platform.OS === "web") {
                      if (typeof window !== "undefined" && window.confirm("Delete todo?")) deleteTodo(todo.id);
                    } else {
                      Alert.alert("Delete todo?", todo.title, [
                        { text: "Cancel", style: "cancel" },
                        { text: "Delete", style: "destructive", onPress: () => deleteTodo(todo.id) },
                      ]);
                    }
                  }}
                  style={{ paddingLeft: 12 }}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <View
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          bottom: Platform.OS === "ios" ? 96 : 78,
          backgroundColor: colors.surface,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 6,
          paddingVertical: 6,
          flexDirection: "row",
          alignItems: "center",
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowOffset: { width: 0, height: 4 },
          shadowRadius: 12,
          elevation: 6,
        }}
      >
        <TextInput
          testID="todo-input"
          value={input}
          onChangeText={setInput}
          placeholder="Add a quick todo..."
          placeholderTextColor={colors.textMuted}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          style={{ flex: 1, color: colors.textPrimary, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14 }}
        />
        <TouchableOpacity
          testID="todo-add-btn"
          onPress={handleAdd}
          disabled={!input.trim()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: input.trim() ? colors.primary : colors.textMuted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({});
