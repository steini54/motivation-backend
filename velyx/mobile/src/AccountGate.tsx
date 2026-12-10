import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, AppState, BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { AuthError, Session } from "@supabase/supabase-js";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import { messages, readLocale, saveLocale, type Locale, type Messages } from "./i18n";

import { deletePhrasebook } from "./phrasebook";
import { deleteAccount, emailRedirect, forgetDeletedAccount, needsPasswordReset, readAuthCallback, setPasswordResetPending, supabase } from "./supabase";
import { uiCopy } from "./uiCopy";
import { colors, styles } from "./styles";

type Form = "signin" | "signup" | "confirm" | "forgot" | "reset" | "delete" | "password";
export type MessageKey = keyof Messages;
export type AccountForm = "signin" | "signup" | "password" | "delete";

/** What the Account tab and the paywall need from the auth layer. */
export type AccountApi = {
  session: Session | null;
  locale: Locale;
  busy: boolean;
  savingLocale: boolean;
  notice: MessageKey | "";
  error: MessageKey | "";
  openForm: (form: AccountForm) => void;
  logout: () => Promise<void>;
  changeLocale: (next: Locale) => Promise<void>;
  saveDisplayName: (name: string) => Promise<boolean>;
  clearNotice: () => void;
};
const forms = {
  signin: { title: "signIn", submit: "signIn" },
  signup: { title: "signUp", submit: "signUp" },
  confirm: { title: "confirm", submit: "resend" },
  forgot: { title: "forgot", submit: "sendLink" },
  reset: { title: "newPw", submit: "savePw" },
  delete: { title: "deleteAccount", submit: "deleteSubmit" },
  password: { title: "changePw", submit: "savePw" },
} as const satisfies Record<Form, { title: MessageKey; submit: MessageKey }>;

function authError(error: AuthError): MessageKey {
  switch (error.code) {
    case "invalid_credentials": return "invalidCredentials";
    case "email_not_confirmed": return "unconfirmed";
    case "weak_password": return "weakPassword";
    case "same_password": return "samePassword";
    case "email_address_not_authorized": return "emailUnavailable";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return "rateLimit";
    case "current_password_invalid": return "invalidCurrent";
    default: return "genericError";
  }
}

export function AccountGate({ children, onShowAccount }: { children: (account: AccountApi) => ReactNode; onShowAccount?: () => void }) {
  const [locale, setLocale] = useState<Locale>("de");
  const [localeReady, setLocaleReady] = useState(false);
  const [savingLocale, setSavingLocale] = useState(false);
  const localeSaving = useRef(false);
  const t = messages[locale];
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountOpen, setAccountOpen] = useState(false);
  const [form, setForm] = useState<Form>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [message, setMessage] = useState<MessageKey | "">("");
  const [error, setError] = useState<MessageKey | "">("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<MessageKey | "">("");
  const [tabError, setTabError] = useState<MessageKey | "">("");
  const sendingRef = useRef(false);

  /** Closes the auth screen and shows the Account tab with an optional message. */
  function toAccount(note: MessageKey | "" = "") {
    setAccountOpen(false);
    changeForm("signin");
    setNotice(note);
    setTabError("");
    onShowAccount?.();
  }

  useEffect(() => {
    let active = true;
    void readLocale().then((stored) => { if (active) setLocale(stored); }).catch(() => undefined)
      .finally(() => { if (active) setLocaleReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    let exchanging = false;
    let recovery = false;
    let lastCode: string | null = null;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") recovery = true;
      if (active && !exchanging) {
        if (event === "PASSWORD_RECOVERY") {
          setAccountOpen(true);
          setForm("reset");
        }
        if (!next && event === "SIGNED_OUT") setForm("signin");
        setSession(next);
      }
    });

    async function consumeLink(url: string | null | undefined) {
      const callback = url ? readAuthCallback(url) : null;
      if (!callback || !active || exchanging || (callback.code !== null && callback.code === lastCode)) return;
      exchanging = true;
      recovery = false;
      lastCode = callback.code;
      setAccountOpen(true);
      setLoading(true);
      setError("");
      setMessage("");
      setPassword("");
      setRepeatPassword("");
      setCurrentPassword("");
      try {
        if (!callback.code) {
          setError("wrongLink");
          return;
        }
        const previous = await needsPasswordReset();
        await setPasswordResetPending(true);
        const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(
          callback.code,
          callback.flowId ? { flowId: callback.flowId } : undefined,
        );
        if (exchangeError) {
          await setPasswordResetPending(previous);
          if (active) setError("wrongLink");
          return;
        }
        const shouldReset = recovery || callback.kind === "reset";
        if (!shouldReset) await setPasswordResetPending(false);
        if (active) {
          if (shouldReset) setForm("reset");
          else toAccount("emailConfirmed");
          setSession(data.session);
        }
      } catch {
        if (active) {
          setSession(null);
          setError("genericError");
        }
      } finally {
        if (Platform.OS === "web") window.history.replaceState(window.history.state, "", "/");
        exchanging = false;
        if (active) setLoading(false);
      }
    }

    async function restore() {
      try {
        const pending = await needsPasswordReset();
        if (!active) return;
        if (pending) {
          setAccountOpen(true);
          setForm("reset");
        }
        const { data, error: restoreError } = await supabase.auth.getSession();
        if (restoreError) throw restoreError;
        if (!active || exchanging) return;
        setSession(data.session);
        if (pending && !data.session) setForm("forgot");
        const url = Platform.OS === "web" ? window.location.href : await Linking.getInitialURL();
        await consumeLink(url);
      } catch {
        if (active) setError("genericError");
      } finally {
        if (active && !exchanging) setLoading(false);
      }
    }

    const linkSubscription = Linking.addEventListener("url", ({ url }) => { void consumeLink(url); });
    const appStateSubscription = Platform.OS === "web" ? null : AppState.addEventListener("change", (state) => {
      if (state === "active") void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    });
    if (Platform.OS !== "web" && AppState.currentState !== "active") void supabase.auth.stopAutoRefresh();
    void restore();

    return () => {
      active = false;
      subscription.unsubscribe();
      linkSubscription.remove();
      appStateSubscription?.remove();
    };
  }, []);

  function changeForm(next: Form) {
    setForm(next);
    setError("");
    setMessage("");
    setPassword("");
    setRepeatPassword("");
    setCurrentPassword("");
  }

  /** Leaves the auth screen and returns to the tab that opened it. */
  function showTranslator() {
    setAccountOpen(false);
    changeForm("signin");
  }

  function openForm(next: AccountForm) {
    if (sendingRef.current) return;
    changeForm(next);
    setAccountOpen(true);
  }

  async function changeLocale(next: Locale) {
    if (next === locale || localeSaving.current) return;
    localeSaving.current = true;
    setSavingLocale(true);
    setTabError("");
    try {
      await saveLocale(next);
      setLocale(next);
    } catch {
      setTabError("localeSaveFailed");
    } finally {
      localeSaving.current = false;
      setSavingLocale(false);
    }
  }

  async function signOut(): Promise<MessageKey | ""> {
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) return authError(signOutError);
      await setPasswordResetPending(false);
      setSession(null);
      changeForm("signin");
      return "";
    } catch {
      return "genericError";
    }
  }

  async function submit() {
    if (sendingRef.current) return;
    setMessage("");
    setError("");
    const address = email.trim();
    const setsPassword = form === "signup" || form === "reset" || form === "password";
    const repeatsPassword = form === "reset" || form === "password";
    if (form !== "reset" && form !== "delete" && form !== "password" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("invalidEmail");
      return;
    }
    if ((form === "signin" || form === "delete") && !password) {
      setError("enterPassword");
      return;
    }
    if (form === "password" && !currentPassword) {
      setError("enterCurrent");
      return;
    }
    if (form === "password" && currentPassword === password) {
      setError("samePassword");
      return;
    }
    if (setsPassword && password.length < 8) {
      setError("shortPassword");
      return;
    }
    if (setsPassword && typeof TextEncoder !== "undefined" && new TextEncoder().encode(password).byteLength > 72) {
      setError("longPassword");
      return;
    }
    if (repeatsPassword && password !== repeatPassword) {
      setError("mismatch");
      return;
    }

    sendingRef.current = true;
    setSending(true);
    try {
      if (form === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: address, password });
        if (signInError) throw signInError;
        await setPasswordResetPending(false);
        showTranslator();
      } else if (form === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: address, password, options: { emailRedirectTo: emailRedirect("confirm") },
        });
        if (signUpError) throw signUpError;
        if (data.session) showTranslator();
        else {
          changeForm("confirm");
          setMessage("checkInbox");
        }
      } else if (form === "confirm") {
        const { error: resendError } = await supabase.auth.resend({
          type: "signup", email: address, options: { emailRedirectTo: emailRedirect("confirm") },
        });
        if (resendError) throw resendError;
        setMessage("checkResend");
      } else if (form === "forgot") {
        const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: emailRedirect("reset") });
        if (recoveryError) throw recoveryError;
        setMessage("checkRecovery");
      } else if (form === "password") {
        const accountId = session?.user.id;
        const address = session?.user.email;
        if (!accountId || !address) return;
        const { data, error: reauthError } = await supabase.auth.signInWithPassword({ email: address, password: currentPassword });
        if (reauthError?.code === "invalid_credentials") {
          setError("invalidCurrent");
          return;
        }
        if (reauthError) throw reauthError;
        if (data.user?.id !== accountId || !data.session) throw new Error("Reauthentication failed");
        const { error: updateError } = await supabase.auth.updateUser({ password, current_password: currentPassword });
        if (updateError) throw updateError;
        toAccount("passwordSaved");
      } else if (form === "delete") {
        const accountId = session?.user.id;
        const address = session?.user.email;
        if (!accountId || !address) return;
        const { data, error: reauthError } = await supabase.auth.signInWithPassword({ email: address, password });
        if (reauthError) throw reauthError;
        if (data.user?.id !== accountId || !data.session) throw new Error("Reauthentication failed");
        if (!await deleteAccount(data.session.access_token)) {
          setError("deleteFailure");
          return;
        }
        try {
          deletePhrasebook(accountId);
        } catch {
          // The account is already gone remotely; a leftover file is unreadable without that account.
        }
        setSession(null);
        setEmail("");
        toAccount("deleted");
        await forgetDeletedAccount();
      } else {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setPassword("");
        setRepeatPassword("");
        const signOutError = await signOut();
        if (signOutError) {
          await setPasswordResetPending(false);
          toAccount("passwordSaved");
          return;
        }
        setMessage("passwordReset");
      }
    } catch (cause) {
      setError(cause && typeof cause === "object" && "code" in cause ? authError(cause as AuthError) : "genericError");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const settingsOpen = accountOpen || form === "reset";
  const u = uiCopy(locale);
  const closesToTab = form === "signin" || form === "password" || form === "delete";

  useEffect(() => {
    if (!settingsOpen || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (sendingRef.current || form === "reset") return true;
      if (closesToTab) showTranslator();
      else changeForm("signin");
      return true;
    });
    return () => subscription.remove();
  }, [settingsOpen, form]);

  if (loading || !localeReady) {
    return <SafeAreaView style={[styles.frame, accountStyles.loading]}><ActivityIndicator accessibilityLabel={t.loading} color={colors.teal} /></SafeAreaView>;
  }

  const screen = forms[form];
  const newPassword = form === "signup" || form === "reset" || form === "password";
  const passwordLabel = form === "reset" || form === "password" ? t.newPw : t.password;

  async function logout() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setTabError("");
    setNotice("");
    try {
      const failure = await signOut();
      if (failure) setTabError(failure);
      else {
        setEmail("");
        setNotice("signedOut");
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  async function saveDisplayName(name: string) {
    const value = name.trim();
    if (!session || sendingRef.current || !value || value.length > 40) return false;
    sendingRef.current = true;
    setSending(true);
    setTabError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ data: { display_name: value } });
      if (updateError) {
        setTabError(authError(updateError));
        return false;
      }
      return true;
    } catch {
      setTabError("genericError");
      return false;
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const api: AccountApi = {
    session, locale, busy: sending, savingLocale, notice, error: tabError,
    openForm, logout, changeLocale, saveDisplayName, clearNotice: () => { setNotice(""); setTabError(""); },
  };

  return (
    <>
      <View style={[styles.frame, settingsOpen && accountStyles.hidden]}>
        {children(api)}
      </View>
      {settingsOpen && (
        <SafeAreaView style={styles.frame}>
          <StatusBar style="dark" />
          <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
              <View style={styles.content}>
                <View style={styles.masthead}>
                  <Text style={styles.wordmark}>VELYX</Text>
                </View>
                {form !== "reset" && (
                  <AccountAction label={closesToTab ? u.back : t.signInBack} icon="arrow-back" disabled={sending}
                    onPress={() => closesToTab ? showTranslator() : changeForm("signin")} />
                )}
                <Text accessibilityRole="header" style={styles.title}>{t[screen.title]}</Text>
                  <View style={accountStyles.panel}>
                    {form === "delete" && (
                      <>
                        <Text style={accountStyles.sectionTitle}>{session?.user.email}</Text>
                        <Text style={styles.label}>{t.deletePrompt}</Text>
                      </>
                    )}
                    {(form === "signin" || form === "signup" || form === "confirm" || form === "forgot") && (
                      <View style={accountStyles.field}>
                        <Text style={styles.label}>{t.email}</Text>
                        <TextInput accessibilityLabel={t.email} autoComplete="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={254} editable={!sending} onChangeText={setEmail} value={email} style={accountStyles.input} />
                      </View>
                    )}
                    {form === "password" && (
                      <View style={accountStyles.field}>
                        <Text style={styles.label}>{t.currentPw}</Text>
                        <TextInput accessibilityLabel={t.currentPw} autoComplete="current-password" secureTextEntry maxLength={256} editable={!sending} onChangeText={setCurrentPassword} value={currentPassword} style={accountStyles.input} />
                      </View>
                    )}
                    {(newPassword || form === "signin" || form === "delete") && (
                      <View style={accountStyles.field}>
                        <Text style={styles.label}>{passwordLabel}</Text>
                        <TextInput accessibilityLabel={passwordLabel} autoComplete={newPassword ? "new-password" : "current-password"} secureTextEntry maxLength={256} editable={!sending} onChangeText={setPassword} value={password} style={accountStyles.input} />
                      </View>
                    )}
                    {(form === "reset" || form === "password") && (
                      <View style={accountStyles.field}>
                        <Text style={styles.label}>{t.repeatPw}</Text>
                        <TextInput accessibilityLabel={t.repeatPw} autoComplete="new-password" secureTextEntry maxLength={256} editable={!sending} onChangeText={setRepeatPassword} value={repeatPassword} style={accountStyles.input} />
                      </View>
                    )}
                    {screen && <Pressable accessibilityRole="button" accessibilityState={{ busy: sending, disabled: sending }} disabled={sending} onPress={submit} style={[styles.primary, form === "delete" && accountStyles.danger, sending && styles.disabled]}>
                      <Text style={styles.primaryLabel}>{sending ? t.wait : t[screen.submit]}</Text>
                    </Pressable>}
                  </View>
                {error ? <Text accessibilityRole="alert" style={accountStyles.error}>{t[error]}</Text> : null}
                {message ? <Text accessibilityLiveRegion="polite" style={accountStyles.message}>{t[message]}</Text> : null}
                {form === "signin" && (
                  <View style={accountStyles.actions}>
                    <AccountAction label={t.signUp} disabled={sending} onPress={() => changeForm("signup")} />
                    <AccountAction label={t.forgot} disabled={sending} onPress={() => changeForm("forgot")} />
                    <AccountAction label={t.resendAction} disabled={sending} onPress={() => changeForm("confirm")} />
                  </View>
                )}
                {form === "reset" && <AccountAction label={t.signInBack} disabled={sending} onPress={() => void signOut().then(setError)} />}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      )}
    </>
  );
}

function AccountAction({ label, disabled, onPress, icon, danger }: {
  label: string;
  disabled: boolean;
  onPress: () => void;
  icon?: ComponentProps<typeof Ionicons>["name"];
  danger?: boolean;
}) {
  const color = danger ? colors.error : colors.teal;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [accountStyles.action, pressed && styles.pressed, disabled && styles.disabled]}>
      {icon && <Ionicons name={icon} size={18} color={color} />}
      <Text style={[accountStyles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const accountStyles = StyleSheet.create({
  loading: { alignItems: "center", justifyContent: "center" },
  panel: { padding: 18, gap: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  field: { gap: 6 },
  hidden: { display: "none" },
  languages: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  languageOption: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.rule, borderRadius: 10 },
  selectedLanguage: { borderColor: colors.teal, backgroundColor: colors.tint },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  danger: { backgroundColor: colors.error },
  input: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.rule, borderRadius: 10, color: colors.ink, fontSize: 16 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 4 },
  action: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 4 },
  actionText: { color: colors.teal, fontSize: 14, fontWeight: "700" },
  message: { color: colors.ink, backgroundColor: colors.tint, padding: 12, borderRadius: 8, lineHeight: 20 },
  error: { color: colors.error, backgroundColor: colors.errorTint, padding: 12, borderRadius: 8, lineHeight: 20 },
});
