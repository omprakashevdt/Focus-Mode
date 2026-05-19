import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/theme/ThemeContext";
import { spacing, typography } from "@/src/theme/tokens";

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  testID?: string;
}

export function EmptyState({ icon = "leaf-outline", title, subtitle, testID }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        alignItems: "center",
        paddingVertical: spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: colors.primarySoft,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing.md,
        }}
      >
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <Text style={[typography.h4, { color: colors.textPrimary, textAlign: "center" }]}>{title}</Text>
      {subtitle ? (
        <Text style={[typography.small, { color: colors.textSecondary, marginTop: 6, textAlign: "center", maxWidth: 280 }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
