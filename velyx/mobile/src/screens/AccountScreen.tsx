import { useEffect, useState, type ComponentProps } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { accessLabels } from "../AccessPanel";
import type { AccountApi } from "../AccountGate";
import { messages } from "../i18n";
import { GoldButton, QuotaPills } from "../membership";
import { privacyPolicyUrl, type Billing } from "../useBilling";
import { uiCopy } from "../uiCopy";
import { colors, serif, styles } from "../styles";

const PANEL_PADDING = 18;

function Row({ icon, label, onPress, disabled = false, danger = false, busy = false }: {
  icon: ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void; disabled?: boolean; danger?: boolean; busy?: boolean;
}) {
  const color = danger ? colors.error : colors.teal;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [local.row, pressed && styles.pressed, disabled && styles.disabled]}>
      <View style={local.rowIcon}>
        {busy ? <ActivityIndicator size="small" color={color} /> : <Ionicons name={icon} size={22} color={color} />}
      </View>
      <Text style={[local.rowLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function AccountScreen({ account, billing, active, aiConsent, revokeConsent }: {
  account: AccountApi; billing: Billing; active: boolean; aiConsent: boolean; revokeConsent: () => void;
}) {
  const { locale, session } = account;
  const t = messages[locale];
  const u = uiCopy(locale);
  const access = accessLabels(locale);
  const storedName = typeof session?.user.user_metadata?.display_name === "string" ? session.user.user_metadata.display_name : "";
  const [name, setName] = useState(storedName);
  const [nameNote, setNameNote] = useState("");
  const [consentNote, setConsentNote] = useState("");

  useEffect(() => { setName(storedName); }, [storedName]);
  // Keep subscription status fresh while this tab is visible.
  useEffect(() => {
    billing.setWatching(active);
    return () => billing.setWatching(false);
  }, [active]);

  const summary = billing.summary;
  const status = billing.purchasePending ? u.pending : billing.subscribed ? u.proActive : summary ? u.free : billing.statusFailed ? u.statusUnknown : u.checking;
  const canManage = Boolean(session) && (billing.nativeReady ? Boolean(summary?.nativeSubscribed || billing.nativeSubscribed) : Boolean(summary?.hasBilling));
  const disabled = account.busy || account.savingLocale;

  async function saveName() {
    setNameNote("");
    if (!name.trim() || name.trim().length > 40) {
      setNameNote(u.nameInvalid);
      return;
    }
    if (await account.saveDisplayName(name)) setNameNote(u.nameSaved);
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <View style={styles.masthead}><Text style={styles.wordmark}>VELYX</Text></View>
        <Text accessibilityRole="header" style={styles.title}>{u.tabAccount}</Text>
        {account.notice ? <Text accessibilityLiveRegion="polite" style={local.message}>{t[account.notice]}</Text> : null}
        {account.error ? <Text accessibilityRole="alert" style={local.error}>{t[account.error]}</Text> : null}

        <View style={local.panel}>
          <View style={local.identity}>
            <Ionicons name="person-circle-outline" size={40} color={colors.teal} />
            <View style={local.identityText}>
              <Text style={local.name}>{session ? (storedName || session.user.email) : u.guest}</Text>
              {session && <Text style={styles.label}>{session.user.email}</Text>}
            </View>
          </View>
          {session ? (
            <View style={local.field}>
              <Text style={styles.label}>{u.displayName}</Text>
              <TextInput accessibilityLabel={u.displayName} value={name} onChangeText={(value) => { setName(value); setNameNote(""); }}
                maxLength={40} editable={!disabled} autoCapitalize="words" style={local.input} />
              <Text style={styles.label}>{u.displayNameHint}</Text>
              <Pressable accessibilityRole="button" disabled={disabled || name.trim() === storedName} onPress={() => void saveName()}
                style={[styles.primary, local.selfStart, (disabled || name.trim() === storedName) && styles.disabled]}>
                <Text style={styles.primaryLabel}>{u.saveName}</Text>
              </Pressable>
              {nameNote ? <Text accessibilityLiveRegion="polite" style={styles.label}>{nameNote}</Text> : null}
            </View>
          ) : (
            <>
              <Text style={styles.consentText}>{u.signInOrUp}</Text>
              <View style={local.buttons}>
                <Pressable accessibilityRole="button" onPress={() => account.openForm("signin")} style={styles.primary}>
                  <Text style={styles.primaryLabel}>{u.signIn}</Text>
                </Pressable>
                <Row icon="person-add-outline" label={u.signUp} onPress={() => account.openForm("signup")} />
              </View>
            </>
          )}
        </View>

        <View style={[local.panel, local.clipped]}>
          <View style={local.planHeader}>
            <Text accessibilityRole="header" style={local.sectionTitle}>{u.plan}</Text>
            {!billing.subscribed && (
              <View style={local.badge} accessibilityLiveRegion="polite">
                {!summary && billing.loading ? <ActivityIndicator size="small" color={colors.teal} />
                  : <Ionicons name={billing.purchasePending ? "time-outline" : "person-outline"} size={16} color={colors.teal} />}
                <Text style={local.badgeText}>{status}</Text>
              </View>
            )}
          </View>
          {billing.subscribed ? (
            <View style={local.pro}>
              <View style={local.proTitleRow}>
                <Ionicons name="star" size={22} color={colors.gold} />
                <Text accessibilityLiveRegion="polite" style={local.proTitle}>{u.proActive}</Text>
              </View>
              <Text style={local.proText}>{u.proDetail}</Text>
            </View>
          ) : (
            <>
              {summary && (
                <View style={local.quota}>
                  <Text style={styles.label}>{access.allowance}</Text>
                  <QuotaPills locale={locale} remaining={summary.remaining} label={access.remainingCount} inset={PANEL_PADDING} />
                </View>
              )}
              {!billing.purchasePending && (
                <View style={local.pro}>
                  <View style={local.proTitleRow}>
                    <Ionicons name="star" size={22} color={colors.gold} />
                    <Text style={local.proTitle}>{u.proTeaser}</Text>
                  </View>
                  <Text style={local.proText}>{u.proTeaserDetail}</Text>
                  <GoldButton label={u.upgrade} disabled={billing.busy} onPress={() => billing.openPanel("billing")} />
                </View>
              )}
            </>
          )}
          <View>
            {canManage && <Row icon="card-outline" label={u.manage} disabled={billing.busy} onPress={() => void billing.act("portal")} />}
            {session && billing.nativeReady && <Row icon="bag-check-outline" label={u.restore} disabled={billing.busy} onPress={() => void billing.act("restore")} />}
            <Row icon="refresh-outline" label={u.refresh} busy={billing.busy} disabled={billing.busy} onPress={() => void billing.refreshNow()} />
          </View>
          {billing.problem ? <Text accessibilityRole="alert" style={local.error}>{billing.problem}</Text> : null}
        </View>

        <View style={local.panel}>
          <Text accessibilityRole="header" style={local.sectionTitle}>{t.appLanguage}</Text>
          <View style={local.buttons}>
            {(["de", "en"] as const).map((option) => (
              <Pressable key={option} accessibilityRole="button" accessibilityLabel={option === "de" ? "Deutsch" : "English"}
                accessibilityState={{ selected: option === locale, disabled: account.savingLocale }} disabled={account.savingLocale}
                onPress={() => void account.changeLocale(option)}
                style={[local.language, option === locale && local.languageActive]}>
                <Text style={local.rowLabel}>{option === "de" ? "Deutsch" : "English"}</Text>
                {option === locale && <Ionicons name="checkmark" size={17} color={colors.teal} />}
              </Pressable>
            ))}
          </View>
        </View>

        {session && (
          <View style={local.panel}>
            <Text accessibilityRole="header" style={local.sectionTitle}>{u.security}</Text>
            <View>
              <Row icon="key-outline" label={t.changePw} disabled={disabled} onPress={() => account.openForm("password")} />
              <Row icon="log-out-outline" label={t.signOut} disabled={disabled} onPress={() => void account.logout()} />
              <Row icon="trash-outline" label={t.deleteAccount} danger disabled={disabled} onPress={() => account.openForm("delete")} />
            </View>
            {account.busy && <ActivityIndicator color={colors.teal} />}
          </View>
        )}

        <View style={local.panel}>
          <Text accessibilityRole="header" style={local.sectionTitle}>{u.privacySection}</Text>
          {aiConsent && <Row icon="shield-outline" label={u.revokeConsent} onPress={() => { revokeConsent(); setConsentNote(u.consentRevoked); }} />}
          {consentNote ? <Text style={styles.label}>{consentNote}</Text> : null}
          <Row icon="document-text-outline" label={u.privacyPolicy}
            onPress={() => void Linking.openURL(privacyPolicyUrl).catch(() => setConsentNote(t.privacyError))} />
        </View>
      </View>
    </ScrollView>
  );
}

const local = StyleSheet.create({
  panel: { marginTop: 14, padding: PANEL_PADDING, gap: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  identityText: { flex: 1, gap: 2 },
  name: { color: colors.ink, fontSize: 19, fontWeight: "800" },
  field: { gap: 7 },
  input: { minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.rule, borderRadius: 10, color: colors.ink, fontSize: 16 },
  selfStart: { alignSelf: "flex-start" },
  buttons: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  clipped: { overflow: "hidden" },
  planHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  badge: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 17, backgroundColor: colors.tint },
  badgeText: { color: colors.teal, fontSize: 14, fontWeight: "800" },
  quota: { gap: 9 },
  pro: { padding: 18, gap: 12, borderRadius: 18, backgroundColor: colors.night },
  proTitleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  proTitle: { flex: 1, color: colors.surface, fontFamily: serif, fontSize: 22, lineHeight: 29 },
  proText: { color: colors.nightMuted, fontSize: 15, lineHeight: 21 },
  row: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
  rowIcon: { width: 26, alignItems: "center" },
  rowLabel: { flexShrink: 1, color: colors.teal, fontSize: 15, fontWeight: "700" },
  language: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.rule, borderRadius: 10 },
  languageActive: { borderColor: colors.teal, backgroundColor: colors.tint },
  message: { marginTop: 4, color: colors.ink, backgroundColor: colors.tint, padding: 12, borderRadius: 8, lineHeight: 20 },
  error: { marginTop: 4, color: colors.error, backgroundColor: colors.errorTint, padding: 12, borderRadius: 8, lineHeight: 20 },
});
