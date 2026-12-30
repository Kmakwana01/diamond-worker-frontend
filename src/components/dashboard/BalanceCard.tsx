import { useApp } from "../../offline/ui";
import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";
import theme from "../../styles/dashboard";

type Props = {
  employerLabel?: string;
  onChoose?: () => void;
  balance?: {
    remainingBalance?: number;
    totalEarnings?: number;
    totalPaid?: number;
  } | null;
};

const BalanceCard: React.FC<Props> = ({ balance, employerLabel, onChoose }) => {
  const { c, p, t: label, money, update } = useApp();
  const formatCurrency = (v = 0) => (p.hidden === "1" ? "••••" : money(v));
  const { t } = useTranslation();

  return (
    <LinearGradient
      colors={["rgba(108, 92, 231, 0.2)", "rgba(162, 155, 254, 0.1)"]}
      style={[styles.balanceCard, { borderColor: c.line }]}
    >
      <View style={styles.balanceRow}>
        <View style={styles.balanceLeft}>
          <Pressable
            disabled={!onChoose}
            onPress={onChoose}
            hitSlop={8}
            accessibilityRole={onChoose ? "button" : undefined}
          >
            <Text
              numberOfLines={1}
              style={[styles.balanceLabel, { color: c.dim }]}
            >
              {(balance?.remainingBalance || 0) < 0
                ? label("Advance")
                : t("home.totalBalance")}
              {employerLabel ? "  ·  " + employerLabel + "  ▾" : ""}
            </Text>
          </Pressable>
          <Text style={[styles.balanceAmount, { color: c.ink }]}>
            {formatCurrency(Math.abs(balance?.remainingBalance || 0))}
          </Text>
        </View>
        <Pressable
          accessibilityLabel={label("Privacy")}
          onPress={() => update({ ...p, hidden: p.hidden === "1" ? "" : "1" })}
          style={styles.balanceIcon}
        >
          <Icon
            name={p.hidden === "1" ? "eye-off-outline" : "wallet-outline"}
            size={moderateScale(28)}
            color={c.ink}
          />
        </Pressable>
      </View>

      <View style={[styles.balanceStats, { borderTopColor: c.line }]}>
        <View style={styles.balanceStat}>
          <Icon
            name="arrow-up"
            size={moderateScale(16)}
            color={theme.colors.success}
          />
          <Text style={[styles.balanceStatLabel, { color: c.dim }]}>
            {t("home.earned")}
          </Text>
          <Text
            style={[styles.balanceStatValue, { color: c.ink, flexShrink: 1 }]}
          >
            {formatCurrency(balance?.totalEarnings)}
          </Text>
        </View>
        <View style={styles.balanceDivider} />
        <View style={styles.balanceStat}>
          <Icon
            name="arrow-down"
            size={moderateScale(16)}
            color={theme.colors.error}
          />
          <Text style={[styles.balanceStatLabel, { color: c.dim }]}>
            {t("home.paid")}
          </Text>
          <Text
            style={[styles.balanceStatValue, { color: c.ink, flexShrink: 1 }]}
          >
            {formatCurrency(balance?.totalPaid)}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  balanceCard: {
    padding: moderateScale(13),
    borderRadius: moderateScale(theme.radii.lg),
    marginBottom: verticalScale(8),
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: verticalScale(10),
  },
  balanceLeft: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: moderateScale(11),
    color: theme.colors.textSecondary,
    fontWeight: "500",
    marginBottom: verticalScale(4),
  },
  balanceAmount: {
    fontSize: moderateScale(28),
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: -1,
  },
  balanceIcon: {
    width: moderateScale(50),
    height: moderateScale(50),
    borderRadius: moderateScale(25),
    backgroundColor: "rgba(108, 92, 231, 0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  balanceStats: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: verticalScale(8),
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  balanceStat: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: scale(6),
  },
  balanceDivider: {
    width: 1,
    height: verticalScale(28),
    backgroundColor: "rgba(255,255,255,0.08)",
    marginHorizontal: scale(theme.spacing.sm),
  },
  balanceStatLabel: {
    fontSize: moderateScale(10),
    color: theme.colors.textSecondary,
    fontWeight: "500",
  },
  balanceStatValue: {
    fontSize: moderateScale(12),
    color: theme.colors.text,
    fontWeight: "700",
    marginLeft: "auto",
  },
});

export default React.memo(BalanceCard);
