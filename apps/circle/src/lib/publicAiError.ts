/** True when a message is a provider dump or one of our short server codes. */
export function isPublicAiErrorText(raw: string | null | undefined): boolean {
  const text = (raw ?? '').trim();
  if (!text || text === 'service_unavailable' || text === 'processing_failed') return true;
  const lower = text.toLowerCase();
  return (
    lower.includes('resource_exhausted') ||
    lower.includes('prepayment') ||
    lower.includes('quota') ||
    lower.includes('aistudio.google.com') ||
    lower.includes('"code":402') ||
    lower.includes('429') ||
    text.startsWith('{') ||
    text.includes('http://') ||
    text.includes('https://') ||
    text.length > 180
  );
}

export function visitCaptureFailureText(
  raw: string | null | undefined,
  t: (key: string) => string,
): string {
  const text = (raw ?? '').trim();
  if (text === 'no_speech') return t('visitCapture.errorNoSpeech');
  if (text === 'transcript_unreliable') return t('visitCapture.errorTranscriptUnreliable');
  const lower = text.toLowerCase();
  if (
    text === 'service_unavailable' ||
    lower.includes('resource_exhausted') ||
    lower.includes('prepayment') ||
    lower.includes('quota') ||
    lower.includes('aistudio.google.com') ||
    lower.includes('"code":402') ||
    lower.includes('429')
  ) {
    return t('visitCapture.errorServiceUnavailable');
  }
  if (isPublicAiErrorText(text)) return t('visitCapture.errorProcessingFailed');
  return text;
}

export function visitCaptureShareText(
  raw: string | null | undefined,
  t: (key: string) => string,
): string {
  const text = (raw ?? '').trim();
  if (text === 'no_speech') return t('visitCapture.errorNoSpeech');
  if (text === 'transcript_unreliable') return t('visitCapture.errorTranscriptUnreliable');
  if (isPublicAiErrorText(text)) return t('visitCapture.errorShareFailed');
  return text;
}
