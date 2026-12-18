import type { CircleMemberRole } from '@medxforce/shared';
import {
  CIRCLE_AI_CLINICAL_DECISION_RESPONSE,
  CIRCLE_AI_CRISIS_RESPONSE,
  detectCircleAiClinicalDecisionRequest,
  detectCircleAiCrisisLanguage,
} from './circleAiGuardrails';
import { isMedxforceApiConfigured, parseMedxforceApiJson, resolveMedxforceApiBase } from './medxforceApi';
import { patientApiAuthHeaders } from './patientApiAuth';

export type CircleAiAssistParams = {
  question: string;
  threadLabel: string;
  memberRole: CircleMemberRole;
  /** Only sent when the user explicitly opts in. */
  recentContext?: string;
};

export function isCircleAiAssistAvailable(): boolean {
  return isMedxforceApiConfigured();
}

/**
 * Private AI guidance. Crisis language returns a fixed sentence and does not call the server.
 */
export async function askCircleAiGuidance(params: CircleAiAssistParams): Promise<string> {
  const question = params.question.trim();
  if (!question) throw new Error('Please enter a question.');

  if (detectCircleAiCrisisLanguage(question)) {
    return CIRCLE_AI_CRISIS_RESPONSE;
  }

  if (detectCircleAiClinicalDecisionRequest(question)) {
    return CIRCLE_AI_CLINICAL_DECISION_RESPONSE;
  }

  const base = resolveMedxforceApiBase();
  const headers = await patientApiAuthHeaders();
  if (!base || !headers) {
    throw new Error('Could not reach AI guidance right now. Try again later.');
  }

  const response = await fetch(`${base}/api/circle/ai-guidance`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      question,
      threadLabel: params.threadLabel,
      memberRole: params.memberRole,
      recentContext: params.recentContext,
    }),
  });

  const data = await parseMedxforceApiJson<{ text?: string }>(response);
  const text = data.text?.trim() || '';
  if (!text) throw new Error('AI returned an empty response. Try rephrasing your question.');
  return text;
}
