import i18n from "../utils/i18n";
import { normalizeDecimalInput, readDeviceLocale } from "./locale";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  CATEGORY_STATS_CONFIG,
  CategoryId,
} from "../config/categoryStatsConfig";
import theme from "../styles/dashboard";
import React, { createContext, useContext, useState } from "react";
import {
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
  Alert,
  Keyboard,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import DateTimePicker from "@react-native-community/datetimepicker";
import { parseISO } from "date-fns";
import { Fields, dayKey } from "./money";
import { Employer, Entry, Template } from "./ledger";
export function palette(dark: boolean) {
  return dark
    ? {
        bg: theme.colors.background,
        card: "#1D2532",
        ink: theme.colors.text,
        dim: theme.colors.textSecondary,
        line: theme.colors.border,
        blue: theme.colors.secondary,
        soft: "rgba(108,92,231,0.22)",
        green: theme.colors.success,
        red: theme.colors.error,
      }
    : {
        bg: "#F4F2FF",
        card: "#FFFFFF",
        ink: "#142341",
        dim: "#536782",
        line: "#DEE6F0",
        blue: "#5B4CD6",
        soft: "#EEEAFE",
        green: "#087567",
        red: "#B42336",
      };
}
export type Panel = {
  page: string;
  row?: Entry;
  id?: string;
  date?: string;
  copy?: boolean;
  period?: string;
  amount?: number;
};
export type State = {
  p: Fields;
  c: ReturnType<typeof palette>;
  t: (s: string) => string;
  money: (v: number) => string;
  employers: Employer[];
  templates: Template[];
  open: (s: Panel) => void;
  close: () => void;
  run: (
    fn: () => Promise<void>,
    stay?: boolean,
    afterCommit?: () => Promise<void>,
  ) => Promise<void>;
  update: (p: Fields) => void;
  dirty: React.MutableRefObject<boolean>;
  rev: number;
  busy: boolean;
  canInteract: () => boolean;
};
export const Context = createContext<State>(null!);
export const useApp = () => useContext(Context);
type Children = { children: React.ReactNode };
export function Txt({
  children,
  size = 15,
  color,
  bold = false,
  center = false,
}: Children & {
  size?: number;
  color?: string;
  bold?: boolean;
  center?: boolean;
}) {
  const { c } = useApp();
  return (
    <Text
      style={{
        fontSize: size,
        color: color || c.ink,
        fontWeight: bold ? "700" : "400",
        textAlign: center ? "center" : "left",
        fontVariant: ["tabular-nums"],
        flexShrink: 1,
      }}
    >
      {children}
    </Text>
  );
}
export function Row({ children, wrap = false }: Children & { wrap?: boolean }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        flexWrap: wrap ? "wrap" : "nowrap",
      }}
    >
      {children}
    </View>
  );
}
export function Fill({ children }: Children) {
  return <View style={{ flex: 1, gap: 5 }}>{children}</View>;
}
export function Card({ children }: Children) {
  const { c } = useApp();
  return (
    <View
      style={{
        backgroundColor: c.card,
        padding: 16,
        borderRadius: theme.radii.md,
        borderWidth: 1,
        borderColor: c.line,
        gap: 12,
      }}
    >
      {children}
    </View>
  );
}
export function Head({ label }: { label: string }) {
  const { t } = useApp();
  return (
    <Txt bold size={19}>
      {t(label)}
    </Txt>
  );
}
export function Btn({
  label,
  on,
  icon,
  primary,
  danger,
  active,
  disabled,
}: {
  label: string;
  on: () => void;
  icon?: string;
  primary?: boolean;
  danger?: boolean;
  active?: boolean;
  disabled?: boolean;
}) {
  const { c, t, busy } = useApp();
  const color = danger ? c.red : primary ? "white" : active ? c.blue : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      accessibilityState={{ selected: !!active, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={on}
      style={({ pressed }) => ({
        opacity: pressed || disabled ? 0.5 : 1,
        minHeight: 48,
        minWidth: 48,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: theme.radii.md,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: primary ? "#6C5CE7" : active ? c.soft : c.card,
        borderColor: primary ? "#6C5CE7" : active ? c.blue : c.line,
        borderWidth: 1,
        flexShrink: 1,
      })}
    >
      {icon && <Icon name={icon} size={18} color={color} />}
      <Txt color={color} bold size={14}>
        {t(label)}
      </Txt>
    </Pressable>
  );
}
export function Options({
  label,
  items,
  value,
  set,
  labels,
  grid = false,
}: {
  label?: string;
  items: string[];
  value: string;
  set: (v: string) => void;
  labels?: string[];
  grid?: boolean;
}) {
  const { c, t } = useApp();
  const buttons = items.map((x, i) => (
    <Btn
      key={x}
      label={labels?.[i] ?? x}
      active={value === x}
      on={() => set(x)}
    />
  ));
  return (
    <View style={{ gap: 8 }}>
      {label && (
        <Txt bold color={c.dim} size={13}>
          {t(label)}
        </Txt>
      )}
      {grid ? (
        <Row wrap>{buttons}</Row>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {buttons}
        </ScrollView>
      )}
    </View>
  );
}
export function Input({
  label,
  value,
  set,
  numeric,
  secret,
}: {
  label: string;
  value?: string;
  set: (v: string) => void;
  numeric?: boolean;
  secret?: boolean;
}) {
  const { c, t } = useApp();
  const [decimalSeparator] = useState(() => readDeviceLocale().decimalSeparator);
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} color={c.dim} bold>
        {t(label)}
      </Txt>
      <TextInput
        accessibilityLabel={t(label)}
        secureTextEntry={secret}
        autoCapitalize={secret ? "none" : "sentences"}
        keyboardType={numeric ? "decimal-pad" : "default"}
        style={{
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 13,
          paddingHorizontal: 14,
          minHeight: 51,
          fontSize: 17,
          color: c.ink,
        }}
        value={value || ""}
        maxLength={numeric ? 18 : 300}
        onChangeText={(text) =>
          set(
            numeric
              ? normalizeDecimalInput(text, decimalSeparator)
              : text,
          )
        }
      />
    </View>
  );
}
export function DateField({
  label = "Date",
  value,
  set,
}: {
  label?: string;
  value: string;
  set: (s: string) => void;
}) {
  const [show, toggle] = useState(false);
  const { t } = useApp();
  return (
    <>
      <Btn
        icon="calendar"
        label={t(label) + "  " + value}
        on={() => toggle(true)}
      />
      {show && (
        <DateTimePicker
          value={parseISO(value)}
          onChange={(_, d) => {
            toggle(false);
            if (d) set(dayKey(d));
          }}
        />
      )}
    </>
  );
}
export function Line({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  const { t, c } = useApp();
  return (
    <Row>
      <Fill>
        <Txt color={c.dim}>{t(label)}</Txt>
      </Fill>
      <Txt bold color={color}>
        {value}
      </Txt>
    </Row>
  );
}
export function Sheet({
  title,
  editing,
  visible = true,
  children,
  back,
}: Children & {
  title: string;
  editing?: boolean;
  visible?: boolean;
  back: () => void;
}) {
  const { c, busy, p, t } = useApp();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const full = title === "Settings" || title === "Details";
  const Container = View;
  const payment = title === "Payment",
    work = title === "Work";
  const display =
    title === "Settings"
      ? i18n.t("profile.profile")
      : title === "Details"
        ? i18n.t("profile.editProfile")
        : editing
          ? t("Edit") + " · " + t(title)
          : work
            ? i18n.t("work.addWork")
            : payment
              ? i18n.t("payment.recordPayment")
              : t(title);
  const sub =
    title === "Settings"
      ? i18n.t("profile.manageAccount")
      : payment
        ? i18n.t("payment.managePayments")
        : work
          ? t(p.job === "Custom" ? p.custom : p.job) + " · " + t(p.method)
          : "";

  const preset = CATEGORY_STATS_CONFIG[p.job.toUpperCase() as CategoryId];
  return (
    <Modal
      transparent
      visible={true}
      onRequestClose={visible ? back : () => {}}
      animationType="slide"
    >
      <View
        style={{
          flex: 1,
          backgroundColor: full ? c.bg : "rgba(0,0,0,0.7)",
          justifyContent: full ? "flex-start" : "flex-end",
        }}
      >
        {!full && (
          <Pressable onPress={visible ? back : undefined} style={{ flex: 1 }} />
        )}
        <Container
          pointerEvents={visible ? "auto" : "none"}
          accessibilityElementsHidden={!visible}
          importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
          style={{
            opacity: visible ? 1 : 0,
            maxHeight: full ? "100%" : "91%",
            height: full ? height : undefined,
            backgroundColor: c.bg,
            borderTopLeftRadius: full ? 0 : 20,
            borderTopRightRadius: full ? 0 : 20,
            paddingHorizontal: 16,
            paddingTop: full ? insets.top + 8 : 14,
            gap: 12,
          }}
        >
          <Row>
            {full && (
              <Pressable
                accessibilityLabel={t("Back")}
                onPress={back}
                disabled={busy}
                style={{ padding: 10 }}
              >
                <MaterialIcon name="arrow-left" size={24} color={c.ink} />
              </Pressable>
            )}
            {(work || payment) && (
              <View
                style={{
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: c.soft,
                }}
              >
                <MaterialIcon
                  name={payment ? "cash-multiple" : preset?.icon || "briefcase"}
                  color={payment ? c.blue : preset?.color || c.blue}
                  size={24}
                />
              </View>
            )}
            <Fill>
              <Txt size={full ? 22 : 19} bold>
                {display}
              </Txt>
              {!!sub && (
                <Txt size={12} color={c.dim}>
                  {sub}
                </Txt>
              )}
            </Fill>
            {busy ? (
              <ActivityIndicator color={c.blue} />
            ) : full ? null : (
              <Pressable
                accessibilityLabel={t("Back")}
                accessibilityRole="button"
                onPress={back}
                style={{
                  padding: 12,
                  borderRadius: 24,
                  backgroundColor: c.card,
                }}
              >
                <MaterialIcon name="close" color={c.ink} size={24} />
              </Pressable>
            )}
          </Row>
          <ScrollView
            style={{ flexShrink: 1, flex: full ? 1 : undefined }}
            nestedScrollEnabled
            removeClippedSubviews={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              paddingBottom: Math.max(20, insets.bottom + 12),
            }}
          >
            <View style={{ gap: full ? 16 : 12 }} collapsable={false}>
              {children}
            </View>
          </ScrollView>
        </Container>
        {!visible && (
          <View
            pointerEvents="auto"
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: c.bg,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="lock" size={48} color={c.blue} />
            <Txt bold>Daily Work</Txt>
          </View>
        )}
      </View>
    </Modal>
  );
}
export function confirm(
  t: State["t"],
  label: string,
  fn: () => void,
  message = "",
) {
  Keyboard.dismiss();
  Alert.alert(t(label), t(message), [
    { text: t("Cancel"), style: "cancel" },
    { text: t("Confirm"), onPress: fn },
  ]);
}
export function EmployerChoice({
  value,
  set,
  all = false,
}: {
  value: string;
  set: (id: string) => void;
  all?: boolean;
}) {
  const { employers } = useApp();
  const rows = employers.filter((e) => all || !e.archived || e.id === value);
  return (
    <Options
      label="Employer"
      items={[...(all ? [""] : []), ...rows.map((e) => e.id)]}
      labels={[
        ...(all ? ["All"] : []),
        ...rows.map((e) => e.name || "Personal"),
      ]}
      value={value}
      set={set}
    />
  );
}
