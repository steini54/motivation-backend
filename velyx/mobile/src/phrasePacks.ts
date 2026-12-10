import type { PartnerLanguage } from "./api";

/** One curated sentence: German text plus its partner-language version and a pronunciation guide for German readers. */
type PackLine = { de: string } & Record<PartnerLanguage, { text: string; sprechschrift: string }>;

export type PackId = "cafe" | "hotel" | "transport";
export const packIds: PackId[] = ["cafe", "hotel", "transport"];
export const packIcons = { cafe: "cafe-outline", hotel: "bed-outline", transport: "bus-outline" } as const;

export const packs: Record<PackId, PackLine[]> = {
  cafe: [
    {
      de: "Einen Kaffee, bitte.",
      it: { text: "Un caffè, per favore.", sprechschrift: "un kaf-FE, per fa-WO-re" },
      fr: { text: "Un café, s’il vous plaît.", sprechschrift: "ön ka-FE, sil wu PLÄ" },
      en: { text: "A coffee, please.", sprechschrift: "e KO-fi, pliis" },
    },
    {
      de: "Ich hätte gern ein stilles Wasser.",
      it: { text: "Vorrei un’acqua naturale.", sprechschrift: "wor-REI u-NAK-kwa na-tu-RA-le" },
      fr: { text: "Je voudrais une eau plate.", sprechschrift: "sche wu-DRÄ ün o PLATT" },
      en: { text: "I’d like a still water.", sprechschrift: "aid laik e STIL wo-ter" },
    },
    {
      de: "Die Rechnung, bitte.",
      it: { text: "Il conto, per favore.", sprechschrift: "il KON-to, per fa-WO-re" },
      fr: { text: "L’addition, s’il vous plaît.", sprechschrift: "la-di-SJON, sil wu PLÄ" },
      en: { text: "The bill, please.", sprechschrift: "de BIL, pliis" },
    },
    {
      de: "Kann ich mit Karte zahlen?",
      it: { text: "Posso pagare con la carta?", sprechschrift: "POS-so pa-GA-re kon la KAR-ta?" },
      fr: { text: "Je peux payer par carte ?", sprechschrift: "sche pö pä-JE par KART?" },
      en: { text: "Can I pay by card?", sprechschrift: "kän ai pei bai KARD?" },
    },
  ],
  hotel: [
    {
      de: "Ich habe ein Zimmer reserviert.",
      it: { text: "Ho prenotato una camera.", sprechschrift: "o pre-no-TA-to u-na KA-me-ra" },
      fr: { text: "J’ai réservé une chambre.", sprechschrift: "sche re-ser-WE ün SCHAN-bre" },
      en: { text: "I have a room booked.", sprechschrift: "ai häw e RUUM bukt" },
    },
    {
      de: "Um wie viel Uhr gibt es Frühstück?",
      it: { text: "A che ora è la colazione?", sprechschrift: "a ke O-ra E la ko-la-TSJO-ne?" },
      fr: { text: "À quelle heure est le petit-déjeuner ?", sprechschrift: "a kel ÖR ä le pe-ti de-schö-NE?" },
      en: { text: "What time is breakfast?", sprechschrift: "wot taim is BREK-fest?" },
    },
    {
      de: "Wie lautet das WLAN-Passwort?",
      it: { text: "Qual è la password del Wi-Fi?", sprechschrift: "kwa-LE la PASS-wörd del WAI-fai?" },
      fr: { text: "Quel est le mot de passe du Wi-Fi ?", sprechschrift: "kel ä le mo de PASS dü wi-FI?" },
      en: { text: "What’s the Wi-Fi password?", sprechschrift: "wots de WAI-fai PASS-wörd?" },
    },
    {
      de: "Kann ich mein Gepäck hier lassen?",
      it: { text: "Posso lasciare qui i bagagli?", sprechschrift: "POS-so la-SCHA-re kwi i ba-GAL-ji?" },
      fr: { text: "Je peux laisser mes bagages ici ?", sprechschrift: "sche pö lä-SE me ba-GASCH i-SI?" },
      en: { text: "Can I leave my luggage here?", sprechschrift: "kän ai liew mai LAG-gidsch hier?" },
    },
  ],
  transport: [
    {
      de: "Wo ist der Bahnhof?",
      it: { text: "Dov’è la stazione?", sprechschrift: "do-WE la sta-TSJO-ne?" },
      fr: { text: "Où est la gare ?", sprechschrift: "u ä la GAR?" },
      en: { text: "Where is the train station?", sprechschrift: "wär is de TREIN-stei-schen?" },
    },
    {
      de: "Ein Ticket ins Zentrum, bitte.",
      it: { text: "Un biglietto per il centro, per favore.", sprechschrift: "un bil-JET-to per il TSCHEN-tro, per fa-WO-re" },
      fr: { text: "Un billet pour le centre-ville, s’il vous plaît.", sprechschrift: "ön bi-JE pur le san-tre-WIL, sil wu PLÄ" },
      en: { text: "A ticket to the city centre, please.", sprechschrift: "e TI-kit tu de SI-ti SEN-ter, pliis" },
    },
    {
      de: "Hält dieser Bus am Flughafen?",
      it: { text: "Questo autobus ferma all’aeroporto?", sprechschrift: "KWE-sto AU-to-bus FER-ma al-la-e-ro-POR-to?" },
      fr: { text: "Ce bus s’arrête à l’aéroport ?", sprechschrift: "se büs sa-RÄT a la-e-ro-POR?" },
      en: { text: "Does this bus stop at the airport?", sprechschrift: "das dis bas STOPP ät di ÄR-port?" },
    },
    {
      de: "Bitte bringen Sie mich zu dieser Adresse.",
      it: { text: "Mi porti a questo indirizzo, per favore.", sprechschrift: "mi POR-ti a KWE-sto in-di-RIT-tso, per fa-WO-re" },
      fr: { text: "Emmenez-moi à cette adresse, s’il vous plaît.", sprechschrift: "am-ne-MWA a sett a-DRESS, sil wu PLÄ" },
      en: { text: "Please take me to this address.", sprechschrift: "pliis teik mi tu dis e-DRESS" },
    },
  ],
};

export type HelpId = "repeat" | "slower" | "write";
export const helpIds: HelpId[] = ["repeat", "slower", "write"];

/** Conversation help phrases. `deFor` spells the German sentence for a reader of the partner language. */
export const helpPhrases: Record<HelpId, PackLine & { deFor: Record<PartnerLanguage, string> }> = {
  repeat: {
    de: "Können Sie das bitte wiederholen?",
    it: { text: "Può ripetere, per favore?", sprechschrift: "pu-O ri-PE-te-re, per fa-WO-re?" },
    fr: { text: "Pouvez-vous répéter, s’il vous plaît ?", sprechschrift: "pu-WE wu re-pe-TE, sil wu PLÄ?" },
    en: { text: "Could you repeat that, please?", sprechschrift: "kud ju ri-PIET dät, pliis?" },
    deFor: {
      it: "KEN-nen si das BIT-te vi-der-HO-len?",
      fr: "KEU-nenn zi dass BI-teu vi-deur-HO-lenn ?",
      en: "KER-nen zee dass BIT-teh vee-der-HOH-len?",
    },
  },
  slower: {
    de: "Können Sie bitte langsamer sprechen?",
    it: { text: "Può parlare più lentamente, per favore?", sprechschrift: "pu-O par-LA-re pju len-ta-MEN-te, per fa-WO-re?" },
    fr: { text: "Pouvez-vous parler plus lentement, s’il vous plaît ?", sprechschrift: "pu-WE wu par-LE plü lan-te-MAN, sil wu PLÄ?" },
    en: { text: "Could you speak more slowly, please?", sprechschrift: "kud ju spiek mor SLOU-li, pliis?" },
    deFor: {
      it: "KEN-nen si BIT-te LANG-sa-mer SHPRE-hen?",
      fr: "KEU-nenn zi BI-teu LANG-za-meur CHPRÈ-khenn ?",
      en: "KER-nen zee BIT-teh LUNG-zah-mer SHPREH-khen?",
    },
  },
  write: {
    de: "Können Sie es bitte aufschreiben?",
    it: { text: "Me lo può scrivere, per favore?", sprechschrift: "me lo pu-O SKRI-we-re, per fa-WO-re?" },
    fr: { text: "Pouvez-vous l’écrire, s’il vous plaît ?", sprechschrift: "pu-WE wu le-KRIR, sil wu PLÄ?" },
    en: { text: "Could you write it down, please?", sprechschrift: "kud ju rait it DAUN, pliis?" },
    deFor: {
      it: "KEN-nen si es BIT-te AUF-shrai-ben?",
      fr: "KEU-nenn zi èss BI-teu AOUF-chraï-benn ?",
      en: "KER-nen zee ess BIT-teh OWF-shry-ben?",
    },
  },
};
