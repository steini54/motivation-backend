import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";

import { languages, type Language } from "./api";
import { supabase } from "./supabase";

export type PhraseOrigin = "translate" | "conversation" | "pack";
export type PhraseInput = {
  sourceLanguage: Language;
  targetLanguage: Language;
  sourceText: string;
  translation: string;
  sprechschrift: string;
  origin: PhraseOrigin;
};
export type SavedPhrase = PhraseInput & { id: string; savedAt: number; pinned: boolean };

const MAX_ENTRIES = 500;
const MAX_FIELD = 2000;

function ownerKey(accountId?: string) {
  // Guests and every account keep separate collections on the same device.
  return accountId ? `account-${accountId.replace(/[^a-zA-Z0-9-]/g, "")}` : "guest";
}

function fileFor(owner: string) {
  return new File(Paths.document, `velyx-phrasebook-${owner}.json`);
}

function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && Object.hasOwn(languages, value);
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.slice(0, MAX_FIELD) : null;
}

function parse(raw: string | null): SavedPhrase[] {
  return raw ? normalize(JSON.parse(raw)) : [];
}

function normalize(data: unknown): SavedPhrase[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item): SavedPhrase[] => {
    if (!item || typeof item !== "object") return [];
    const entry = item as Record<string, unknown>;
    const sourceText = text(entry.sourceText);
    const translation = text(entry.translation);
    const sprechschrift = text(entry.sprechschrift);
    if (typeof entry.id !== "string" || !isLanguage(entry.sourceLanguage) || !isLanguage(entry.targetLanguage) ||
      !sourceText || !translation || !sprechschrift) return [];
    const origin = entry.origin === "conversation" || entry.origin === "pack" ? entry.origin : "translate";
    return [{
      id: entry.id,
      sourceLanguage: entry.sourceLanguage,
      targetLanguage: entry.targetLanguage,
      sourceText,
      translation,
      sprechschrift,
      origin,
      savedAt: typeof entry.savedAt === "number" ? entry.savedAt : 0,
      pinned: entry.pinned === true,
    }];
  }).slice(0, MAX_ENTRIES);
}

async function readEntries(owner: string): Promise<SavedPhrase[]> {
  if (Platform.OS === "web") return parse(window.localStorage.getItem(`velyx-phrasebook-${owner}`));
  const file = fileFor(owner);
  return file.exists ? parse(await file.text()) : [];
}

async function writeEntries(owner: string, entries: SavedPhrase[]) {
  const body = JSON.stringify(entries);
  if (Platform.OS === "web") {
    window.localStorage.setItem(`velyx-phrasebook-${owner}`, body);
    return;
  }
  const file = fileFor(owner);
  if (!file.exists) file.create();
  await file.write(body);
}

/** Removes the local collection of an account, e.g. after the account was deleted. */
export function deletePhrasebook(accountId: string) {
  const owner = ownerKey(accountId);
  if (Platform.OS === "web") {
    window.localStorage.removeItem(`velyx-phrasebook-${owner}`);
    return;
  }
  const file = fileFor(owner);
  if (file.exists) file.delete();
}

export function sortPhrases(entries: SavedPhrase[]) {
  return [...entries].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.savedAt - a.savedAt);
}

function samePhrase(a: PhraseInput, b: PhraseInput) {
  return a.sourceLanguage === b.sourceLanguage && a.targetLanguage === b.targetLanguage &&
    a.sourceText.trim() === b.sourceText.trim() && a.translation.trim() === b.translation.trim();
}

export type Phrasebook = {
  entries: SavedPhrase[];
  ready: boolean;
  failed: boolean;
  offline: boolean;
  isSaved: (phrase: PhraseInput) => boolean;
  save: (phrase: PhraseInput) => Promise<boolean>;
  togglePin: (id: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};

const table = "velyx_phrases";
const columns = "id, source_language, target_language, source_text, translation, sprechschrift, origin, pinned, saved_at";
type Row = {
  id: string; source_language: string; target_language: string; source_text: string; translation: string;
  sprechschrift: string; origin: string; pinned: boolean; saved_at: string;
};

function fromRows(rows: Row[]): SavedPhrase[] {
  return normalize(rows.map((row) => ({
    id: row.id,
    sourceLanguage: row.source_language,
    targetLanguage: row.target_language,
    sourceText: row.source_text,
    translation: row.translation,
    sprechschrift: row.sprechschrift,
    origin: row.origin,
    pinned: row.pinned,
    savedAt: Date.parse(row.saved_at) || 0,
  })));
}

function toRow(phrase: PhraseInput) {
  return {
    source_language: phrase.sourceLanguage,
    target_language: phrase.targetLanguage,
    source_text: phrase.sourceText.trim().slice(0, MAX_FIELD),
    translation: phrase.translation.trim().slice(0, MAX_FIELD),
    sprechschrift: phrase.sprechschrift.trim().slice(0, MAX_FIELD),
    origin: phrase.origin,
  };
}

async function fetchRemote(): Promise<SavedPhrase[]> {
  const { data, error } = await supabase.from(table).select(columns).order("saved_at", { ascending: false }).limit(MAX_ENTRIES);
  if (error) throw error;
  return fromRows((data ?? []) as Row[]);
}

/** Uploads phrases that only exist in the local cache, e.g. saved before the database sync existed. */
async function uploadMissing(local: SavedPhrase[], remote: SavedPhrase[]) {
  const missing = local.filter((entry) => !remote.some((item) => samePhrase(item, entry)));
  if (!missing.length) return false;
  const { error } = await supabase.from(table).upsert(
    missing.map((entry) => ({ ...toRow(entry), pinned: entry.pinned, saved_at: new Date(entry.savedAt || Date.now()).toISOString() })),
    { onConflict: "account_id,source_language,target_language,source_text,translation", ignoreDuplicates: true },
  );
  if (error) throw error;
  return true;
}

/**
 * Guests keep their phrasebook on the device. Signed-in accounts store it in Supabase
 * (row-level security: own rows only) and keep a local copy for offline reading.
 */
export function usePhrasebook(accountId?: string): Phrasebook {
  const owner = ownerKey(accountId);
  const remote = Boolean(accountId);
  const [entries, setEntries] = useState<SavedPhrase[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const current = useRef<SavedPhrase[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  function apply(next: SavedPhrase[]) {
    current.current = next;
    setEntries(next);
    void writeEntries(owner, next).catch(() => undefined);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      let cached: SavedPhrase[] = [];
      try {
        cached = await readEntries(owner);
        if (!active) return;
        current.current = cached;
        setEntries(cached);
      } catch {
        if (active && !remote) setFailed(true);
      }
      if (!remote) return;
      try {
        let latest = await fetchRemote();
        if (await uploadMissing(cached, latest)) latest = await fetchRemote();
        if (!active) return;
        apply(latest);
        setOffline(false);
      } catch {
        if (active) setOffline(true);
      }
    }
    void load().finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [owner]);

  const run = useCallback((task: () => Promise<void>) => {
    // Writes run one after another so quick taps cannot overwrite each other.
    const next = queue.current.then(async () => {
      await task();
      setFailed(false);
      return true;
    }).catch(() => false);
    queue.current = next;
    return next;
  }, []);

  async function save(phrase: PhraseInput) {
    return run(async () => {
      if (current.current.some((entry) => samePhrase(entry, phrase))) return;
      if (remote) {
        const { data, error } = await supabase.from(table).insert(toRow(phrase)).select(columns).single();
        if (error?.code === "23505") {
          apply(await fetchRemote());
          return;
        }
        if (error || !data) throw error ?? new Error("Phrase was not saved");
        apply([...fromRows([data as Row]), ...current.current].slice(0, MAX_ENTRIES));
        return;
      }
      apply([{
        ...phrase,
        sourceText: phrase.sourceText.trim(),
        translation: phrase.translation.trim(),
        sprechschrift: phrase.sprechschrift.trim(),
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        savedAt: Date.now(),
        pinned: false,
      }, ...current.current].slice(0, MAX_ENTRIES));
      await writeEntries(owner, current.current);
    });
  }

  async function togglePin(id: string) {
    return run(async () => {
      const entry = current.current.find((item) => item.id === id);
      if (!entry) return;
      if (remote) {
        const { error } = await supabase.from(table).update({ pinned: !entry.pinned }).eq("id", id);
        if (error) throw error;
      }
      apply(current.current.map((item) => item.id === id ? { ...item, pinned: !item.pinned } : item));
      if (!remote) await writeEntries(owner, current.current);
    });
  }

  async function remove(id: string) {
    return run(async () => {
      if (remote) {
        const { error } = await supabase.from(table).delete().eq("id", id);
        if (error) throw error;
      }
      apply(current.current.filter((item) => item.id !== id));
      if (!remote) await writeEntries(owner, current.current);
    });
  }

  return {
    entries,
    ready,
    failed,
    offline,
    isSaved: (phrase) => entries.some((entry) => samePhrase(entry, phrase)),
    save,
    togglePin,
    remove,
  };
}
