import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ActivityIndicator, BackHandler, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { AccountGate, type AccountApi } from "./src/AccountGate";
import { AccessPanel } from "./src/AccessPanel";
import { usePhrasebook } from "./src/phrasebook";
import { AccountScreen } from "./src/screens/AccountScreen";
import { ConversationScreen } from "./src/screens/ConversationScreen";
import { PhrasebookScreen } from "./src/screens/PhrasebookScreen";
import { TranslateScreen } from "./src/screens/TranslateScreen";
import { TabBar, type TabId } from "./src/TabBar";
import { readAiConsent, rememberTutorial, saveAiConsent, tutorialSeen } from "./src/trialStorage";
import { uiCopy } from "./src/uiCopy";
import { privacyPolicyUrl, useBilling } from "./src/useBilling";
import { useVoiceInput } from "./src/useVoiceInput";
import { colors, styles } from "./src/styles";

function Shell({ account, tab, setTab, returnToBilling }: {
  account: AccountApi;
  tab: TabId;
  setTab: Dispatch<SetStateAction<TabId>>;
  returnToBilling: React.RefObject<boolean>;
}) {
  const { locale, session } = account;
  const accessToken = session?.access_token;
  const accountId = session?.user.id;
  const u = uiCopy(locale);
  const [aiConsent, setAiConsent] = useState<boolean | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const voice = useVoiceInput();
  const phrasebook = usePhrasebook(accountId);
  const billing = useBilling({ locale, accessToken, accountId });

  useEffect(() => {
    let active = true;
    if (accessToken && returnToBilling.current) {
      // Signed in from the paywall: continue where the user left off.
      returnToBilling.current = false;
      billing.openPanel("billing");
    } else if (!accessToken) {
      void tutorialSeen().then((seen) => {
        if (active && !seen) billing.openPanel("guide");
      }).catch(() => undefined);
    }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    void readAiConsent().then((granted) => { if (active) setAiConsent(granted); }).catch(() => { if (active) setAiConsent(false); });
    return () => { active = false; };
  }, []);

  function changeConsent(granted: boolean) {
    setAiConsent(granted);
    // If storing fails, the consent still holds for this session and is asked again next launch.
    void saveAiConsent(granted).catch(() => undefined);
  }

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function selectTab(next: TabId) {
    if (next === tab) return;
    // A recording never continues in the background of another tab.
    if (voice.owner) void voice.cancel();
    Keyboard.dismiss();
    if (tab === "account") account.clearNotice();
    setTab(next);
  }

  useEffect(() => {
    if (Platform.OS !== "android" || tab === "translate") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      selectTab("translate");
      return true;
    });
    return () => subscription.remove();
  }, [tab, voice.owner]);

  function closePanel() {
    if (billing.panel === "guide") void rememberTutorial().catch(() => undefined);
    billing.closePanel();
  }

  const openPaywall = (exhausted: boolean) => billing.openPanel("billing", exhausted);
  if (aiConsent === null) {
    return <SafeAreaView style={[styles.frame, local.loading]}><ActivityIndicator color={colors.teal} /></SafeAreaView>;
  }
  const screen = (id: TabId) => [local.screen, tab !== id && local.hidden];

  return (
    <SafeAreaView style={styles.frame} edges={["top"]}>
      <StatusBar style="dark" />
      <AccessPanel locale={locale} screen={billing.panel} signedIn={Boolean(accessToken)} summary={billing.summary}
        nativeReady={billing.nativeReady} nativePrice={billing.nativePlan?.price} privacyUrl={privacyPolicyUrl}
        nativeSubscribed={billing.nativeSubscribed} purchasePending={billing.purchasePending} showActivation={billing.showActivation}
        onDismissActivation={billing.dismissActivation} exhausted={billing.exhausted} busy={billing.busy} problem={billing.problem}
        onClose={closePanel}
        onSignIn={() => {
          returnToBilling.current = billing.panel === "billing";
          closePanel();
          account.openForm("signin");
        }}
        onRefresh={() => void billing.refresh()}
        onBilling={(kind) => void billing.act(kind)} />
      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={screen("translate")}>
          <TranslateScreen locale={locale} accessToken={accessToken} voice={voice} phrasebook={phrasebook}
            aiConsent={aiConsent} onConsent={() => changeConsent(true)} openPaywall={openPaywall} />
        </View>
        <View style={screen("conversation")}>
          <ConversationScreen locale={locale} accessToken={accessToken} voice={voice} phrasebook={phrasebook}
            aiConsent={aiConsent} onConsent={() => changeConsent(true)} openPaywall={openPaywall} />
        </View>
        <View style={screen("phrasebook")}>
          <PhrasebookScreen locale={locale} phrasebook={phrasebook} active={tab === "phrasebook"} goTranslate={() => selectTab("translate")} />
        </View>
        <View style={screen("account")}>
          <AccountScreen account={account} billing={billing} active={tab === "account"} aiConsent={aiConsent}
            revokeConsent={() => changeConsent(false)} />
        </View>
      </KeyboardAvoidingView>
      {!keyboardOpen && <TabBar active={tab} copy={u} onSelect={selectTab} />}
    </SafeAreaView>
  );
}

export default function App() {
  const returnToBilling = useRef(false);
  const [tab, setTab] = useState<TabId>("translate");
  return (
    <SafeAreaProvider>
      <AccountGate onShowAccount={() => setTab("account")}>{(account) => (
        // A new account gets fresh screens, a fresh conversation, and its own phrasebook.
        <Shell key={account.session?.user.id ?? "guest"} account={account} tab={tab} setTab={setTab} returnToBilling={returnToBilling} />
      )}</AccountGate>
    </SafeAreaProvider>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  hidden: { display: "none" },
  loading: { alignItems: "center", justifyContent: "center" },
});
