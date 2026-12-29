import { useApp } from "../../offline/ui";
// src/components/common/AppHeader.tsx
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";
import theme from "../../styles/dashboard";

// ✅ CATEGORY DISPLAY NAMES - Now using translation keys
const CATEGORY_DISPLAY_CONFIG: Record<
  string,
  { nameKey: string; emoji: string }
> = {
  DIAMOND: { nameKey: "categories.diamondWorker", emoji: "💎" },
  PLUMBER: { nameKey: "categories.plumber", emoji: "🔧" },
  CARPENTER: { nameKey: "categories.carpenter", emoji: "🪵" },
  ELECTRICIAN: { nameKey: "categories.electrician", emoji: "⚡" },
  PAINTER: { nameKey: "categories.painter", emoji: "🎨" },
  MASON: { nameKey: "categories.mason", emoji: "🧱" },
  CUSTOM: { nameKey: "categories.worker", emoji: "👤" },
};

interface AppHeaderProps {
  insets: { top: number; bottom: number; left: number; right: number };
  title?: string; // Custom title (if not using category)
  subtitle?: string; // Custom subtitle (if not using category)
  showCategory?: boolean; // Show dynamic category name (default: true)
  showProfile?: boolean; // Show profile button (default: true)
  onProfilePress?: () => void;
  leftIcon?: string; // Left icon (e.g., "arrow-left", "menu")
  onLeftPress?: () => void;
  rightIcon?: string; // Right icon
  onRightPress?: () => void;
}

const AppHeader: React.FC<AppHeaderProps> = ({
  insets,
  title,
  subtitle,
  showCategory = true,
  showProfile = true,
  onProfilePress,
  leftIcon,
  onLeftPress,
  rightIcon,
  onRightPress,
}) => {
  const { t } = useTranslation();

  const { p, c, t: label } = useApp();
  const config = CATEGORY_DISPLAY_CONFIG[p.job.toUpperCase()];
  const symbols: Record<string, string> = {
    Driver: "🚚",
    Textile: "🧵",
    Factory: "🏭",
    Tailor: "✂️",
    Mechanic: "🔧",
    Agriculture: "🌾",
    Delivery: "📦",
    Shop: "🏪",
    Employee: "💼",
    Freelancer: "💻",
  };
  const name =
    p.job === "Custom" ? p.custom : config ? t(config.nameKey) : label(p.job);
  const headerTitle = showCategory
    ? (config?.emoji || symbols[p.job] || "👷") + " " + name
    : title || t("common.welcome");
  const headerSubtitle = showCategory ? t("home.welcomeBack") : subtitle || "";

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: c.bg,
          borderBottomColor: c.line,
          paddingTop: (insets.top || 0) + 10,
        },
      ]}
    >
      {/* Left Icon */}
      {leftIcon && (
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={onLeftPress}
          activeOpacity={0.7}
        >
          <Icon name={leftIcon} size={moderateScale(24)} color={c.ink} />
        </TouchableOpacity>
      )}

      {/* Title & Subtitle */}
      <View style={styles.headerLeft}>
        <Text style={[styles.subtitle, { color: c.dim }]}>
          {headerSubtitle}
        </Text>
        <Text style={[styles.title, { color: c.ink }]}>{headerTitle}</Text>
      </View>

      {/* Right Side - Profile or Custom Icon */}
      {rightIcon && (
        <TouchableOpacity
          accessibilityLabel={label("Add")}
          style={styles.iconBtn}
          onPress={onRightPress}
          activeOpacity={0.7}
        >
          <Icon name={rightIcon} size={moderateScale(22)} color={c.ink} />
        </TouchableOpacity>
      )}

      {showProfile && (
        <TouchableOpacity
          accessibilityLabel={label("Settings")}
          style={[
            styles.profileBtn,
            { backgroundColor: c.card, borderColor: c.line },
          ]}
          onPress={onProfilePress}
          activeOpacity={0.7}
        >
          <Icon name="account" size={moderateScale(22)} color={c.ink} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: verticalScale(50),
    paddingBottom: verticalScale(12),
    paddingHorizontal: scale(16),
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerLeft: {
    flex: 1,
  },
  subtitle: {
    fontSize: moderateScale(13),
    color: theme.colors.textSecondary,
    fontWeight: "500",
  },
  title: {
    fontSize: moderateScale(22),
    fontWeight: "800",
    color: theme.colors.text,
    marginTop: verticalScale(2),
  },
  iconBtn: {
    padding: moderateScale(8),
  },
  profileBtn: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(20),
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});

export default React.memo(AppHeader);
