import { useApp } from "../../offline/ui";
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";
import theme from "../../styles/dashboard";

type Props = {
  stats?: {
    totalEntries?: number;
    totalQuantity?: number;
    quantityLabel?: string;
    avgEarnings?: number;
    avgQuantityPerEntry?: number;
  } | null;
};

const StatItem: React.FC<{
  icon: string;
  label: string;
  value: string;
  bg: string;
  iconColor: string;
}> = ({ icon, label, value, bg, iconColor }) => {
  const { c } = useApp();
  return (
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.line }]}>
      <View style={[s.iconSmall, { backgroundColor: bg }]}>
        <Icon name={icon} size={moderateScale(18)} color={iconColor} />
      </View>
      <Text style={[s.value, { color: c.ink }]}>{value}</Text>
      <Text style={[s.label, { color: c.dim, textAlign: "center" }]}>
        {label}
      </Text>
    </View>
  );
};

const StatsGrid: React.FC<Props> = ({ stats }) => {
  const { t } = useTranslation();
  const { p, money } = useApp();
  const categoryConfig =
    p.job === "Diamond"
      ? { icon: "diamond-stone", color: "#3B82F6" }
      : p.method === "Hour"
        ? { icon: "clock-outline", color: "#00D9A3" }
        : {
            icon: p.job === "Driver" ? "car" : "cube-outline",
            color: "#00D9A3",
          };
  const totalEntries = stats?.totalEntries ?? 0;
  const totalQuantity = stats?.totalQuantity ?? 0;
  const quantityLabel = stats?.quantityLabel ?? "Items";
  const avgEarnings = stats?.avgEarnings ?? 0;

  return (
    <View style={styles.row}>
      <StatItem
        icon="briefcase-check"
        label={t("home.entries")}
        bg="#6C5CE720"
        iconColor="#6C5CE7"
        value={`${totalEntries}`}
      />
      <StatItem
        icon={categoryConfig.icon} // Dynamic icon based on category
        label={quantityLabel} // Dynamic label
        bg={`${categoryConfig.color}20`} // Dynamic background color
        iconColor={categoryConfig.color} // Dynamic icon color
        value={`${totalQuantity}`}
      />
      <StatItem
        icon="chart-line"
        label={t("home.avgPerEntry")}
        bg="#FFB80020"
        iconColor="#FFB800"
        value={p.hidden === "1" ? "••••" : money(avgEarnings)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: scale(theme.spacing.sm),
    marginBottom: verticalScale(12),
  },
});

const s = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: moderateScale(theme.radii.md),
    padding: moderateScale(10),
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconSmall: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: verticalScale(4),
  },
  value: {
    fontSize: moderateScale(18),
    fontWeight: "800",
    color: theme.colors.text,
    marginBottom: verticalScale(2),
  },
  label: {
    fontSize: moderateScale(10),
    color: theme.colors.textSecondary,
    fontWeight: "600",
  },
});

export default React.memo(StatsGrid);
