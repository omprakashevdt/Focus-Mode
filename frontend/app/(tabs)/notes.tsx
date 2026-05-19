import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Card, Pill } from "@/src/components/Card";
import { EmptyState } from "@/src/components/EmptyState";
import { useTheme } from "@/src/theme/ThemeContext";
import { useApp, Note } from "@/src/store/AppContext";
import { spacing, radius, typography } from "@/src/theme/tokens";
import { haptic } from "@/src/lib/haptics";

export default function NotesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { notes, addNote, updateNote, togglePinNote, deleteNote } = useApp();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (params.new === "1") {
      setEditing(null);
      setOpen(true);
      router.setParams({ new: undefined });
    }
  }, [params.new]);

  const filtered = useMemo(() => {
    let list = notes;
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter((n) => n.title.toLowerCase().includes(s) || n.content.toLowerCase().includes(s) || n.tags.some((t) => t.toLowerCase().includes(s)));
    }
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [notes, search]);

  const pinned = filtered.filter((n) => n.pinned);
  const others = filtered.filter((n) => !n.pinned);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Notes"
        subtitle={`${notes.length} note${notes.length === 1 ? "" : "s"}`}
        right={
          <TouchableOpacity
            testID="note-add-btn"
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
          }}
        >
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            testID="note-search-input"
            value={search}
            onChangeText={setSearch}
            placeholder="Search notes or tags"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, color: colors.textPrimary, paddingHorizontal: 8, paddingVertical: 10, fontSize: 14 }}
          />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 100, paddingTop: spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <Card style={{ marginTop: spacing.lg }}>
            <EmptyState icon="document-text-outline" title="No notes yet" subtitle="Tap + to create your first note." />
          </Card>
        ) : (
          <>
            {pinned.length > 0 ? (
              <View>
                <Text style={[typography.overline, { color: colors.textSecondary, marginBottom: spacing.sm }]}>PINNED</Text>
                {pinned.map((note) => (
                  <NoteCard key={note.id} note={note} onPress={() => { setEditing(note); setOpen(true); }} onPin={() => togglePinNote(note.id)} onDelete={() => deleteNote(note.id)} />
                ))}
              </View>
            ) : null}
            {others.length > 0 ? (
              <View style={{ marginTop: pinned.length ? spacing.md : 0 }}>
                {pinned.length > 0 ? (
                  <Text style={[typography.overline, { color: colors.textSecondary, marginBottom: spacing.sm }]}>OTHERS</Text>
                ) : null}
                {others.map((note) => (
                  <NoteCard key={note.id} note={note} onPress={() => { setEditing(note); setOpen(true); }} onPin={() => togglePinNote(note.id)} onDelete={() => deleteNote(note.id)} />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <NoteEditor
        open={open}
        editing={editing}
        onClose={() => setOpen(false)}
        onSave={(data) => {
          if (editing) updateNote(editing.id, data);
          else addNote({ title: data.title ?? "", content: data.content ?? "", tags: data.tags });
          setOpen(false);
        }}
      />
    </View>
  );
}

function NoteCard({ note, onPress, onPin, onDelete }: { note: Note; onPress: () => void; onPin: () => void; onDelete: () => void }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity onPress={onPress} testID={`note-${note.id}`}>
      <Card style={{ marginBottom: spacing.sm }} padding={spacing.md}>
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700" }} numberOfLines={1}>
              {note.title || "Untitled"}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }} numberOfLines={3}>
              {note.content || "No content"}
            </Text>
            {note.tags.length > 0 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: spacing.sm }}>
                {note.tags.slice(0, 4).map((tag) => (
                  <Pill key={tag} label={`#${tag}`} />
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ alignItems: "center", gap: 8 }}>
            <TouchableOpacity onPress={onPin} testID={`note-pin-${note.id}`}>
              <Ionicons name={note.pinned ? "bookmark" : "bookmark-outline"} size={18} color={note.pinned ? colors.primary : colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              testID={`note-delete-${note.id}`}
              onPress={() => {
                if (Platform.OS === "web") {
                  if (typeof window !== "undefined" && window.confirm("Delete this note?")) onDelete();
                } else {
                  Alert.alert("Delete note?", note.title || "Untitled", [
                    { text: "Cancel", style: "cancel" },
                    { text: "Delete", style: "destructive", onPress: onDelete },
                  ]);
                }
              }}
            >
              <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

function NoteEditor({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Note | null;
  onClose: () => void;
  onSave: (data: Partial<Note>) => void;
}) {
  const { colors } = useTheme();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setContent(editing?.content ?? "");
      setTags(editing?.tags?.join(", ") ?? "");
    }
  }, [open, editing]);

  const submit = () => {
    const tagList = tags.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean);
    if (!title.trim() && !content.trim()) return;
    onSave({ title: title.trim(), content: content.trim(), tags: tagList });
  };

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: spacing.md,
          }}
        >
          <TouchableOpacity testID="note-cancel-btn" onPress={onClose}>
            <Text style={{ color: colors.textSecondary, fontWeight: "600", fontSize: 15 }}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[typography.h4, { color: colors.textPrimary }]}>{editing ? "Edit Note" : "New Note"}</Text>
          <TouchableOpacity testID="note-save-btn" onPress={submit}>
            <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 15 }}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
          <TextInput
            testID="note-title-input"
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={colors.textMuted}
            style={{ fontSize: 24, fontWeight: "800", color: colors.textPrimary, marginBottom: spacing.md }}
            autoFocus
          />
          <TextInput
            testID="note-content-input"
            value={content}
            onChangeText={setContent}
            placeholder="Start writing..."
            placeholderTextColor={colors.textMuted}
            multiline
            style={{ fontSize: 16, color: colors.textPrimary, minHeight: 240, textAlignVertical: "top", lineHeight: 24 }}
          />
          <Text style={[typography.overline, { color: colors.textSecondary, marginTop: spacing.lg, marginBottom: 6 }]}>TAGS</Text>
          <TextInput
            testID="note-tags-input"
            value={tags}
            onChangeText={setTags}
            placeholder="work, idea, urgent"
            placeholderTextColor={colors.textMuted}
            style={{
              fontSize: 14,
              color: colors.textPrimary,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              paddingHorizontal: spacing.md,
              paddingVertical: 10,
              backgroundColor: colors.surface,
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
