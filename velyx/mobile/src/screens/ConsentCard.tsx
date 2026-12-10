import { Pressable, Text, View } from "react-native";

import { messages, type Locale } from "../i18n";
import { styles } from "../styles";

/** AI processing consent, shared by Translate and Conversation. */
export function ConsentCard({ locale, onAgree }: { locale: Locale; onAgree: () => void }) {
  const t = messages[locale];
  return (
    <View style={styles.consent}>
      <Text style={styles.composerLabel}>{t.aiTranslation}</Text>
      <Text style={styles.consentText}>{t.consent}</Text>
      <Pressable accessibilityRole="button" onPress={onAgree} style={styles.primary}>
        <Text style={styles.primaryLabel}>{t.agree}</Text>
      </Pressable>
    </View>
  );
}
