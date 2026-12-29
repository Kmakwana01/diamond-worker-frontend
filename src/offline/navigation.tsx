import React, { Fragment, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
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
  const [width, setWidth] = useState(0);
  const center = width / 2;
  const surface = dark ? "#12121C" : c.card;
  // The raised button stays inside this reserved area, away from the banner
  // and scroll content above. The shaped bar makes a real cradle around it.
  const outline = `M0 34 H${center - 50}
    C${center - 36} 34 ${center - 42} 80 ${center} 80
    C${center + 42} 80 ${center + 36} 34 ${center + 50} 34
    H${width} V96 H0 Z`;
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: 96, backgroundColor: c.bg }}
    >
      {width > 0 && (
        <Svg
          pointerEvents="none"
          width={width}
          height={96}
          style={{ position: "absolute" }}
        >
          <Path d={outline} fill={surface} stroke={c.line} strokeWidth={1} />
        </Svg>
      )}
      <View
        style={{
          flexDirection: "row",
          paddingHorizontal: 8,
          marginTop: 34,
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
        accessibilityLabel={t("Add work")}
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => go("Add")}
        android_ripple={{ color: "#A29BFE", borderless: true, radius: 32 }}
        style={({ pressed }) => ({
          position: "absolute",
          top: 8,
          left: "50%",
          marginLeft: -32,
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#6C5CE7",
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
