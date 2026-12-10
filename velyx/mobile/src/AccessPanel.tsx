import { ActivityIndicator, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { languageNames, messages, type Locale } from "./i18n";
import type { AccessSummary, PartnerLanguage } from "./api";
import type { NativeAction } from "./nativePurchases";
import { colors, styles } from "./styles";

const copy = {
  de: {
    guide: "So funktioniert VELYX",
    stepOne: "Wähle Deutsch und Italienisch, Französisch oder Englisch.",
    stepTwo: "Sprich oder tippe einen Satz. Du erhältst die Übersetzung und eine leicht lesbare Aussprachehilfe.",
    stepThree: "Teste zwei Sätze je Sprachpaar kostenlos. Beide Richtungen teilen sich das Kontingent.",
    startGuest: "Kostenlos ausprobieren",
    close: "Schließen",
    membership: "VELYX Pro",
    benefit: "Unbegrenzt übersetzen und Aussprachehilfen nutzen.",
    allowance: "Dein kostenloses Kontingent",
    remainingCount: "{count} von 2 Sätzen frei",
    limitReached: "Für dieses Sprachpaar hast du beide kostenlosen Sätze genutzt.",
    subscribe: "Abonnieren",
    manage: "Abo verwalten",
    active: "Dein Abo ist aktiv.",
    activated: "Willkommen bei VELYX Pro!",
    activatedDetail: "Dein VELYX Pro-Abo ist jetzt aktiv.",
    continue: "Weiter",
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
    benefit: "Unlimited translations with an easy-to-read pronunciation guide.",
    allowance: "Your free allowance",
    remainingCount: "{count} of 2 free sentences left",
    limitReached: "You’ve used both free sentences for this language pair.",
    subscribe: "Subscribe",
    manage: "Manage subscription",
    active: "Your subscription is active.",
    activated: "Welcome to VELYX Pro!",
    activatedDetail: "Your VELYX Pro subscription is now active.",
    continue: "Continue",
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
  locale, screen, signedIn, summary, exhausted, busy, problem, onClose, onSignIn, onRefresh, onBilling,
  nativeReady, nativePrice, nativeSubscribed, purchasePending, showActivation, onDismissActivation, privacyUrl,
}: {
  locale: Locale;
  screen: "guide" | "billing" | null;
  signedIn: boolean;
  summary: AccessSummary | null;
  exhausted: boolean;
  busy: boolean;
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
  onDismissActivation: () => void;
  privacyUrl?: string;
}) {
  const t = copy[locale];
  const m = messages[locale];
  const names = languageNames[locale];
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

  if (!screen) return null;

  return (
    <Modal visible animationType="slide" onRequestClose={showActivation ? onDismissActivation : onClose}>
      <SafeAreaView style={styles.frame}>
        <ScrollView contentContainerStyle={styles.scroll} accessibilityElementsHidden={showActivation}
          importantForAccessibility={showActivation ? "no-hide-descendants" : "auto"}>
          <View style={styles.content}>
            <View style={styles.masthead}><Text style={styles.wordmark}>VELYX</Text></View>
            <Text accessibilityRole="header" style={styles.title}>{guide ? t.guide : t.membership}</Text>
            <View style={panelStyles.card}>
              {guide ? (
                <>
                  <Text style={panelStyles.body}>{t.stepOne}</Text>
                  <Text style={panelStyles.body}>{t.stepTwo}</Text>
                  <Text style={panelStyles.body}>{t.stepThree}</Text>
                </>
              ) : (
                <>
                  {subscribed && <Text style={panelStyles.body}>{t.active}</Text>}
                  <Text style={panelStyles.body}>{t.benefit}</Text>
                  {!signedIn && <Text style={panelStyles.body}>{t.authPrompt}</Text>}
                  {signedIn && !subscribed && !subscribe && !busy && !problem && !purchasePending && <Text style={panelStyles.body}>{t.unavailable}</Text>}
                  {signedIn && subscribe && displayedPrice && <Text style={panelStyles.price}>{displayedPrice}</Text>}
                  {signedIn && subscribe && nativeCheckout && <>
                    <Text style={panelStyles.body}>{t.autoRenew}</Text>
                    <Text accessibilityRole="link" onPress={() => void Linking.openURL(termsUrl).catch(() => undefined)} style={panelStyles.actionLabel}>{t.terms}</Text>
                    {policy && <Text accessibilityRole="link" onPress={() => void Linking.openURL(policy).catch(() => undefined)} style={panelStyles.actionLabel}>{t.privacy}</Text>}
                  </>}
                </>
              )}
              {problem ? <Text accessibilityRole="alert" style={styles.errorText}>{problem}</Text> :
                !guide && purchasePending && !subscribed ? <Text style={panelStyles.body}>{t.billingPending}</Text> : null}
              {busy && <ActivityIndicator color={colors.teal} />}
              {guide && <Action label={t.startGuest} primary onPress={onClose} />}
              {!signedIn && <Action label={m.signIn} primary={!guide} onPress={onSignIn} />}
              {signedIn && subscribe && <Action label={t.subscribe} primary disabled={busy} onPress={() => onBilling("checkout")} />}
              {signedIn && manage && <Action label={t.manage} disabled={busy} onPress={() => onBilling("portal")} />}
              {!guide && signedIn && nativeReady && <Action label={t.restore} disabled={busy} onPress={() => onBilling("restore")} />}
              {!guide && <Action label={t.refresh} disabled={busy} onPress={onRefresh} />}
              {!guide && <Action label={t.close} disabled={busy} onPress={onClose} />}
            </View>
            {!guide && summary && !subscribed && <View style={[panelStyles.card, panelStyles.allowanceCard]}>
              <Text accessibilityRole="header" style={panelStyles.allowance}>{t.allowance}</Text>
              {exhausted && <Text style={panelStyles.body}>{t.limitReached}</Text>}
              {(["it", "fr", "en"] as PartnerLanguage[]).map((partner) => (
                <View style={panelStyles.row} key={partner}>
                  <Text style={panelStyles.body}>{names.de} ↔ {names[partner]}</Text>
                  <Text style={styles.label}>{t.remainingCount.replace("{count}", String(summary.remaining[partner]))}</Text>
                </View>
              ))}
            </View>}
          </View>
        </ScrollView>
        {!guide && showActivation && <View style={panelStyles.dialogBackdrop}>
          <View accessibilityViewIsModal style={panelStyles.dialog}>
            <Text accessibilityRole="alert" style={panelStyles.allowance}>{t.activated}</Text>
            <Text style={panelStyles.body}>{t.activatedDetail}</Text>
            <Action label={t.continue} primary onPress={onDismissActivation} />
          </View>
        </View>}
      </SafeAreaView>
    </Modal>
  );
}

function Action({ label, onPress, disabled = false, primary = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={[primary ? styles.primary : panelStyles.action, disabled && styles.disabled]}>
      <Text style={primary ? styles.primaryLabel : panelStyles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const panelStyles = StyleSheet.create({
  card: { padding: 18, gap: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  body: { color: colors.ink, fontSize: 16, lineHeight: 23 },
  price: { color: colors.ink, fontSize: 26, fontWeight: "700" },
  allowance: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  allowanceCard: { marginTop: 12 },
  row: { gap: 5, paddingVertical: 6 },
  action: { minHeight: 48, justifyContent: "center" },
  actionLabel: { color: colors.teal, fontSize: 15, fontWeight: "700" },
  dialogBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: "#0007", justifyContent: "center", padding: 24 },
  dialog: { alignSelf: "center", width: "100%", maxWidth: 420, gap: 16, padding: 24,
    borderRadius: 16, backgroundColor: colors.surface },
});
