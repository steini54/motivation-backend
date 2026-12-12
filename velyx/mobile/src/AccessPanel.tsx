import { ActivityIndicator, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import { messages, type Locale } from "./i18n";
import type { AccessSummary } from "./api";
import { ActivationDialog, Benefits, GoldButton, QuotaPills } from "./membership";
import type { NativeAction } from "./nativePurchases";
import { colors, serif, styles } from "./styles";

const copy = {
  de: {
    guide: "So funktioniert VELYX",
    stepOne: "Wähle Deutsch und Italienisch, Französisch oder Englisch.",
    stepTwo: "Sprich oder tippe einen Satz. Du erhältst die Übersetzung und eine leicht lesbare Aussprachehilfe.",
    stepThree: "Teste zwei Sätze je Sprachpaar kostenlos. Beide Richtungen teilen sich das Kontingent.",
    startGuest: "Kostenlos ausprobieren",
    close: "Schließen",
    membership: "VELYX Pro",
    headline: "Sprich ohne Limit.",
    benefit: "Für jedes Gespräch, das nicht nach zwei Sätzen endet.",
    benefits: [
      "Unbegrenzt übersetzen, ohne Satzkontingent",
      "Sprechen oder tippen, auch im Gespräch zu zweit",
      "Deutsch mit Italienisch, Französisch und Englisch",
      "Aussprachehilfe zu jeder Übersetzung",
    ],
    loadingOffer: "Angebot wird geladen …",
    allowance: "Dein kostenloses Kontingent",
    remainingCount: "{count} von 2 Sätzen frei",
    limitReached: "Für dieses Sprachpaar hast du beide kostenlosen Sätze genutzt.",
    subscribe: "Jetzt Pro werden",
    manage: "Abo verwalten",
    active: "Dein Abo ist aktiv.",
    activated: "Willkommen bei VELYX Pro!",
    activatedDetail: "Dein Abo ist jetzt aktiv. Sprich, so viel du möchtest.",
    continue: "Los geht’s",
    authPrompt: "Melde dich an, um dein Testkontingent zu übernehmen und ein Abo abzuschließen.",
    unavailable: "Dein Store bietet dieses Abo derzeit nicht an. Prüfe dein Store-Konto und dessen Land.",
    storeLoadError: "Der Store konnte das Abo nicht laden. Prüfe deine Verbindung und das Land deines Store-Kontos.",
    billingUnavailable: "Der Abostatus konnte nicht geprüft werden. Bitte versuche es erneut.",
    refresh: "Status aktualisieren",
    billingPending: "Die Zahlung wird noch verarbeitet. Aktualisiere den Status in Kürze.",
    billingExists: "Du hast bereits ein Abo oder eine offene Zahlung. Öffne die Abo-Verwaltung.",
    restore: "Käufe wiederherstellen",
    nothingToRestore: "Für dieses Konto wurde kein aktives Abo gefunden.",
    autoRenew: "Monatsabo mit automatischer Verlängerung. Du kannst es in den Einstellungen des Stores kündigen.",
    terms: "Nutzungsbedingungen",
    privacy: "Datenschutzerklärung",
    day: "Tag",
    week: "Woche",
    month: "Monat",
    year: "Jahr",
    pricePeriod: "{price} je {count}{period}",
  },
  en: {
    guide: "How VELYX works",
    stepOne: "Choose German and Italian, French, or English.",
    stepTwo: "Speak or type a sentence. You’ll get the translation and an easy-to-read pronunciation guide.",
    stepThree: "Try two sentences per language pair for free. Both directions share the quota.",
    startGuest: "Try for free",
    close: "Close",
    membership: "VELYX Pro",
    headline: "Speak without limits.",
    benefit: "For every conversation that goes beyond two sentences.",
    benefits: [
      "Unlimited translations, no sentence allowance",
      "Speak or type, including two-person conversations",
      "German with Italian, French, and English",
      "A pronunciation guide for every translation",
    ],
    loadingOffer: "Loading your offer …",
    allowance: "Your free allowance",
    remainingCount: "{count} of 2 free sentences left",
    limitReached: "You’ve used both free sentences for this language pair.",
    subscribe: "Go Pro now",
    manage: "Manage subscription",
    active: "Your subscription is active.",
    activated: "Welcome to VELYX Pro!",
    activatedDetail: "Your subscription is now active. Speak as much as you like.",
    continue: "Let’s go",
    authPrompt: "Sign in to keep your trial progress and subscribe.",
    unavailable: "Your store isn’t offering this subscription. Check your store account and its country.",
    storeLoadError: "The store couldn’t load the subscription. Check your connection and your store account’s country.",
    billingUnavailable: "Subscription status couldn’t be verified. Please try again.",
    refresh: "Refresh status",
    billingPending: "Your payment is still processing. Refresh the status shortly.",
    billingExists: "You already have a subscription or a pending payment. Open Manage subscription.",
    restore: "Restore purchases",
    nothingToRestore: "No active subscription was found for this account.",
    autoRenew: "Monthly subscription with automatic renewal. You can cancel it in your store settings.",
    terms: "Terms of use",
    privacy: "Privacy policy",
    day: "day",
    week: "week",
    month: "month",
    year: "year",
    pricePeriod: "{price} per {count}{period}",
  },
};

export function billingMessage(locale: Locale, code: string) {
  const t = copy[locale];
  if (code === "billing_pending") return t.billingPending;
  if (code === "billing_exists") return t.billingExists;
  if (code === "billing_unavailable") return t.billingUnavailable;
  return messages[locale].genericError;
}

export function accessLabels(locale: Locale) {
  return copy[locale];
}

export function AccessPanel({
  locale, screen, signedIn, summary, exhausted, busy, loading, problem, onClose, onSignIn, onRefresh, onBilling,
  nativeReady, nativePrice, nativeSubscribed, purchasePending, showActivation, privacyUrl,
}: {
  locale: Locale;
  screen: "guide" | "billing" | null;
  signedIn: boolean;
  summary: AccessSummary | null;
  exhausted: boolean;
  busy: boolean;
  loading: boolean;
  problem: string;
  onClose: () => void;
  onSignIn: () => void;
  onRefresh: () => void;
  onBilling: (kind: NativeAction) => void;
  nativeReady: boolean;
  nativePrice?: string;
  nativeSubscribed: boolean | null;
  purchasePending: boolean;
  showActivation: boolean;
  privacyUrl?: string;
}) {
  const t = copy[locale];
  const m = messages[locale];
  const guide = screen === "guide";
  const price = summary?.price;
  const localizedPrice = price && new Intl.NumberFormat(locale, { style: "currency", currency: price.currency });
  const priceLabel = price && localizedPrice && t.pricePeriod
    .replace("{price}", localizedPrice.format(price.amount / 10 ** (localizedPrice.resolvedOptions().maximumFractionDigits ?? 2)))
    .replace("{count}", price.count === 1 ? "" : `${price.count} `)
    .replace("{period}", t[price.interval]);
  const policy = privacyUrl?.startsWith("https://") ? privacyUrl : undefined;
  const nativeCheckout = nativeReady && nativePrice && policy;
  const displayedPrice = Platform.OS === "web" ? priceLabel : nativeCheckout && t.pricePeriod
    .replace("{price}", nativePrice).replace("{count}", "").replace("{period}", t.month);
  const subscribed = Boolean(summary?.subscribed || nativeSubscribed);
  const subscribe = !subscribed && (Platform.OS === "web" ? Boolean(price) :
    nativeSubscribed === false && !purchasePending && Boolean(nativeCheckout));
  const manage = Platform.OS === "web" ? Boolean(price && summary?.hasBilling) :
    nativeReady && Boolean(summary?.nativeSubscribed || nativeSubscribed);
  const termsUrl = Platform.OS === "ios" ? "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" :
    "https://play.google.com/intl/en_us/about/play-terms/";

  const activation = showActivation && (
    <ActivationDialog title={t.activated} detail={t.activatedDetail} items={t.benefits} action={t.continue} onDone={onClose} />
  );

  // A purchase can also be confirmed while the Account tab is open, without the paywall behind it.
  if (!screen) {
    return activation ? (
      <Modal key="activation" visible transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
        {activation}
      </Modal>
    ) : null;
  }

  if (guide) {
    return (
      <Modal key="guide" visible animationType="slide" onRequestClose={onClose}>
        <SafeAreaView style={styles.frame}>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.content}>
              <View style={styles.masthead}><Text style={styles.wordmark}>VELYX</Text></View>
              <Text accessibilityRole="header" style={styles.title}>{t.guide}</Text>
              <View style={panelStyles.card}>
                {[t.stepOne, t.stepTwo, t.stepThree].map((step, index) => (
                  <View key={step} style={panelStyles.step}>
                    <View style={panelStyles.stepNumber}><Text style={panelStyles.stepNumberText}>{index + 1}</Text></View>
                    <Text style={panelStyles.body}>{step}</Text>
                  </View>
                ))}
                <Pressable accessibilityRole="button" onPress={onClose} style={[styles.primary, panelStyles.center]}>
                  <Text style={styles.primaryLabel}>{t.startGuest}</Text>
                </Pressable>
                {!signedIn && <Link label={m.signIn} color={colors.teal} onPress={onSignIn} />}
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  }

  const waiting = busy || loading;
  return (
    <Modal key="billing" visible statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onClose}>
      <StatusBar style="light" />
      <SafeAreaView style={panelStyles.night}>
        <ScrollView contentContainerStyle={styles.scroll} accessibilityElementsHidden={showActivation}
          importantForAccessibility={showActivation ? "no-hide-descendants" : "auto"}>
          <View style={[styles.content, panelStyles.paywall]}>
            <View style={panelStyles.top}>
              <View style={panelStyles.proBadge}>
                <Ionicons name="star" size={15} color={colors.night} />
                <Text style={panelStyles.proBadgeText}>{t.membership}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={onClose} hitSlop={6}
                style={({ pressed }) => [panelStyles.close, pressed && styles.pressed]}>
                <Ionicons name="close" size={24} color={colors.surface} />
              </Pressable>
            </View>

            <View style={panelStyles.intro}>
              <Text accessibilityRole="header" style={panelStyles.headline}>{t.headline}</Text>
              <Text style={panelStyles.lead}>{subscribed ? t.active : exhausted ? t.limitReached : t.benefit}</Text>
            </View>
            <Benefits items={t.benefits} />

            {signedIn && subscribe && displayedPrice && <Text style={panelStyles.price}>{displayedPrice}</Text>}
            {!signedIn && <Text style={panelStyles.lead}>{t.authPrompt}</Text>}
            {signedIn && !subscribed && !subscribe && !problem && !purchasePending && (waiting
              ? <View style={panelStyles.loading}><ActivityIndicator color={colors.gold} /><Text style={panelStyles.lead}>{t.loadingOffer}</Text></View>
              : <Text style={panelStyles.lead}>{t.unavailable}</Text>)}
            {problem ? <Text accessibilityRole="alert" style={panelStyles.problem}>{problem}</Text>
              : purchasePending && !subscribed ? <Text style={panelStyles.lead}>{t.billingPending}</Text> : null}

            {!signedIn && <GoldButton label={m.signIn} onPress={onSignIn} />}
            {signedIn && subscribe && <GoldButton label={t.subscribe} disabled={busy} onPress={() => onBilling("checkout")} />}
            {signedIn && manage && <GoldButton label={t.manage} disabled={busy} onPress={() => onBilling("portal")} />}
            {busy && <ActivityIndicator color={colors.gold} />}
            {signedIn && subscribe && nativeCheckout && <Text style={panelStyles.small}>{t.autoRenew}</Text>}

            {!subscribed && summary && (
              <View style={panelStyles.allowanceCard}>
                <Text accessibilityRole="header" style={panelStyles.allowance}>{t.allowance}</Text>
                <QuotaPills locale={locale} remaining={summary.remaining} label={t.remainingCount} inset={18} />
              </View>
            )}

            <View style={panelStyles.links}>
              {signedIn && nativeReady && <Link label={t.restore} disabled={busy} onPress={() => onBilling("restore")} />}
              <Link label={t.refresh} disabled={busy} onPress={onRefresh} />
              {nativeCheckout && <Link label={t.terms} onPress={() => void Linking.openURL(termsUrl).catch(() => undefined)} />}
              {policy && <Link label={t.privacy} onPress={() => void Linking.openURL(policy).catch(() => undefined)} />}
            </View>
          </View>
        </ScrollView>
        {activation}
      </SafeAreaView>
    </Modal>
  );
}

function Link({ label, onPress, disabled = false, color = colors.nightMuted }: {
  label: string; onPress: () => void; disabled?: boolean; color?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [panelStyles.link, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[panelStyles.linkLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const panelStyles = StyleSheet.create({
  card: { padding: 18, gap: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  body: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 23 },
  step: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  stepNumber: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.tint },
  stepNumberText: { color: colors.teal, fontSize: 14, fontWeight: "800" },
  center: { alignItems: "center" },
  night: { flex: 1, backgroundColor: colors.night },
  paywall: { flexGrow: 1, gap: 22, paddingTop: 14 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  proBadge: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.gold },
  proBadgeText: { color: colors.night, fontSize: 14, fontWeight: "800" },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.nightRule },
  intro: { marginTop: 8, gap: 10 },
  headline: { color: colors.surface, fontFamily: serif, fontSize: 40, lineHeight: 48 },
  lead: { flexShrink: 1, color: colors.nightMuted, fontSize: 16, lineHeight: 23 },
  price: { marginTop: 4, color: colors.gold, fontSize: 27, lineHeight: 35, fontWeight: "800" },
  loading: { flexDirection: "row", alignItems: "center", gap: 12 },
  problem: { padding: 13, borderRadius: 12, overflow: "hidden", color: colors.error, backgroundColor: colors.errorTint, fontSize: 15, lineHeight: 21 },
  small: { marginTop: -8, color: colors.nightMuted, fontSize: 13, lineHeight: 19, textAlign: "center" },
  allowance: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  allowanceCard: { padding: 18, gap: 13, borderRadius: 22, overflow: "hidden", backgroundColor: colors.surface },
  links: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 22 },
  link: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  linkLabel: { fontSize: 14, fontWeight: "700" },
});
