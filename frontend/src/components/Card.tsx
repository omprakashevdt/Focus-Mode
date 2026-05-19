import React from "react";
import { View, Text, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { useTheme } from "@/src/theme/ThemeContext";
import { radius, spacing, typography } from "@/src/theme/tokens";

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  testID?: string;
}

export function Card({ children, style, padding = spacing.lg, testID }: CardProps) {
  const { colors, mode } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.border,
          padding,
          shadowColor: "#000",
          shadowOpacity: mode === "light" ? 0.04 : 0,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  testID?: string;
}

export function SectionHeader({ title, subtitle, right, testID }: SectionHeaderProps) {
  const { colors } = useTheme();
  return (
    <View testID={testID} style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={[typography.h3, { color: colors.textPrimary }]}>{title}</Text>
        {subtitle ? (
          <Text style={[typography.small, { color: colors.textSecondary, marginTop: 2 }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Pill({ label, color, bg, testID }: { label: string; color?: string; bg?: string; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: bg ?? colors.primarySoft,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: color ?? colors.primary, letterSpacing: 0.4 }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
});
