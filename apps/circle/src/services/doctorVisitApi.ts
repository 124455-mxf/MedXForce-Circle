import { firebase } from '../lib/firebaseClient';

function apiBase(): string {
  const explicit = (import.meta.env.VITE_MEDXFORCE_API_URL as string | undefined)?.trim();
  if (explicit) return explicit.replace(/\/$/, '');
  if (import.meta.env.DEV) return 'http://localhost:3000';
  return '';
}

export async function startDoctorVisitOnTablet(input: {
  patientId: string;
  startedByName: string;
}): Promise<{ claimExpiresAt: number }> {
  const user = firebase.auth.currentUser;
  if (!user) throw new Error('Sign in required');
  const token = await user.getIdToken();
  const res = await fetch(`${apiBase()}/api/doctor-visit/start`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      patientId: input.patientId,
      startedByName: input.startedByName,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string; claimExpiresAt?: number };
  if (!res.ok) throw new Error(data.message || 'Could not show the doctor code.');
  const claimExpiresAt =
    typeof data.claimExpiresAt === 'number' && Number.isFinite(data.claimExpiresAt)
      ? data.claimExpiresAt
      : Date.now() + 15_000;
  return { claimExpiresAt };
}

export async function endDoctorVisitOnTablet(patientId: string): Promise<void> {
  const user = firebase.auth.currentUser;
  if (!user || !patientId) return;
  const token = await user.getIdToken();
  void fetch(`${apiBase()}/api/doctor-visit/end`, {
    method: 'POST',
    keepalive: true,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ patientId }),
  });
}
