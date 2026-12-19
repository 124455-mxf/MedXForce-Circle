import type { CircleUiLanguage } from './circleLanguages';
import { normalizeCircleUiLanguage } from './circleLanguages';
import { isMedxforceApiConfigured, resolveMedxforceApiBase } from './medxforceApi';
import { patientApiAuthHeaders } from './patientApiAuth';

const liveTranslationCache = new Map<string, string>();
const detectLanguageCache = new Map<string, CircleUiLanguage | null>();

function cacheKey(text: string, language: CircleUiLanguage): string {
  return `${language}::${text.trim()}`;
}

export function isCirclePatientMessageTranslateAvailable(): boolean {
  return isMedxforceApiConfigured();
}

async function postPatientAi<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T | null> {
  const base = resolveMedxforceApiBase();
  const headers = await patientApiAuthHeaders();
  if (!base || !headers) return null;
  try {
    const response = await fetch(`${base}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch (err) {
    console.warn('[circlePatientMessageTranslate]', err);
    return null;
  }
}

/** Detect whether typed text is English, German, Spanish, or Polish. */
export async function detectTypedTextLanguage(text: string): Promise<CircleUiLanguage | null> {
  const trimmed = text.trim();
  if (trimmed.length < 4) return null;

  const cached = detectLanguageCache.get(trimmed);
  if (cached !== undefined) return cached;

  const detectedBody = await postPatientAi<{ language?: string }>(
    '/api/communication/detect-language',
    { text: trimmed, fallbackLanguage: 'English' },
  );
  const raw = detectedBody?.language?.trim() || '';

  if (!raw || raw === 'Unknown') {
    detectLanguageCache.set(trimmed, null);
    return null;
  }

  const word = raw.split(/\s+/)[0];
  const detected =
    word === 'German' || word === 'Spanish' || word === 'Polish' || word === 'English'
      ? word
      : normalizeCircleUiLanguage(word);

  detectLanguageCache.set(trimmed, detected);
  return detected;
}

function clipTranslatedText(text: string, max: number): string {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (trimmed.length <= max) return trimmed;
  const cut = trimmed.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > 40 ? cut.slice(0, space) : cut).trim();
}

/**
 * Translate because the two app languages differ. No language detection.
 * The original text comes back when the call fails or the languages match.
 */
export async function translateForAppLanguage(
  text: string,
  sourceLanguage: CircleUiLanguage,
  targetLanguage: CircleUiLanguage,
  maxLength: number,
): Promise<string> {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (!trimmed || sourceLanguage === targetLanguage) return clipTranslatedText(trimmed, maxLength);
  const key = cacheKey(trimmed, targetLanguage);
  const cached = liveTranslationCache.get(key);
  if (cached) return clipTranslatedText(cached, maxLength);
  if (!isMedxforceApiConfigured()) return clipTranslatedText(trimmed, maxLength);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const translatedBody = await postPatientAi<{ translated?: string }>(
      '/api/communication/translate-to',
      { text: trimmed, targetLanguage },
      controller.signal,
    );
    const translated = translatedBody?.translated?.trim() || null;
    if (!translated) return clipTranslatedText(trimmed, maxLength);
    let result = translated;
    if (
      (result.startsWith('"') && result.endsWith('"')) ||
      (result.startsWith('“') && result.endsWith('”'))
    ) {
      result = result.slice(1, -1).trim();
    }
    if (!result) return clipTranslatedText(trimmed, maxLength);
    liveTranslationCache.set(key, result);
    return clipTranslatedText(result, maxLength);
  } catch (err) {
    console.warn('[circlePatientMessageTranslate]', err);
    return clipTranslatedText(trimmed, maxLength);
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Live translation for patient-authored text when Firestore has no stored entry
 * for the viewer language — mirrors patient-app autoTranslateReply on read.
 */
export async function translatePatientMessageForViewer(
  text: string,
  viewerLanguage: CircleUiLanguage,
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;

  const key = cacheKey(trimmed, viewerLanguage);
  const cached = liveTranslationCache.get(key);
  if (cached) return cached;

  const detected = await detectTypedTextLanguage(trimmed);
  if (detected === viewerLanguage) return trimmed;

  if (!isMedxforceApiConfigured()) return trimmed;

  try {
    const translatedBody = await postPatientAi<{ translated?: string }>('/api/communication/translate-to', {
      text: trimmed,
      targetLanguage: viewerLanguage,
    });
    const translated = translatedBody?.translated?.trim() || null;
    if (!translated) return trimmed;

    let result = translated;
    if (result.startsWith('"') && result.endsWith('"')) {
      result = result.slice(1, -1);
    }
    if (result && result !== trimmed) {
      liveTranslationCache.set(key, result);
      return result;
    }
    return trimmed;
  } catch (err) {
    console.warn('[circlePatientMessageTranslate]', err);
    return trimmed;
  }
}
