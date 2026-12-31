import React, { Fragment } from "react";
import { Pressable, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useApp } from "./ui";

const items = [
  { page: "Home", label: "Home", icon: "view-dashboard" },
  { page: "Diary", label: "Work", icon: "briefcase" },
  { page: "Reports", label: "Reports", icon: "chart-bar" },
  { page: "Payments", label: "Payments", icon: "credit-card" },
];

export function BottomNavigation({
  tab,
  dark,
  go,
}: {
  tab: string;
  dark: boolean;
  go: (page: string) => void;
}) {
  const { c, t, busy } = useApp();
  const surface = dark ? "#12121C" : c.card;
  return (
    <View style={{ height: 82, marginTop: -20, zIndex: 2 }}>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 20,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: surface,
          borderTopWidth: 1,
          borderTopColor: c.line,
        }}
      />
      <View
        style={{
          flexDirection: "row",
          paddingHorizontal: 8,
          marginTop: 20,
          height: 62,
        }}
      >
        {items.map((item, index) => (
          <Fragment key={item.page}>
            {index === 2 && <View style={{ width: 88 }} />}
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={t(item.label)}
              accessibilityState={{
                selected: tab === item.page,
                disabled: busy,
              }}
              disabled={busy}
              onPress={() => go(item.page)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 48,
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                opacity: pressed || busy ? 0.6 : 1,
              })}
            >
              <Icon
                name={item.icon}
                size={24}
                color={tab === item.page ? "#6C5CE7" : c.dim}
              />
              <View
                style={{
                  width: 28,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor:
                    tab === item.page ? "#6C5CE7" : "transparent",
                }}
              />
            </Pressable>
          </Fragment>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Add")}
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => go("Add")}
        android_ripple={{ color: "#A29BFE", borderless: true, radius: 32 }}
        style={({ pressed }) => ({
          position: "absolute",
          top: 0,
          left: "50%",
          marginLeft: -32,
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#6C5CE7",
          borderWidth: 3,
          borderColor: surface,
          opacity: busy ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          elevation: 6,
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.22,
          shadowRadius: 5,
        })}
      >
        <Icon name="plus" size={34} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
