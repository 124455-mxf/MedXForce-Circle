import './nodeWindowShim';
import assert from 'node:assert/strict';
import {
  circlePostCategory,
  circlePostInboxViewsForMember,
  isCirclePostUnread,
  resolveCircleInboxViewForThread,
} from './circlePostInboxViews';
import type { CircleMemberThreadPost } from '@medxforce/shared';

const proxy = 'proxy';
const caregiver = 'caregiver';
const friend = 'friend';

for (const role of [proxy, caregiver] as const) {
  assert.equal(
    resolveCircleInboxViewForThread('care_transition', 'restricted', role),
    'care_transition',
    `${role}: keep Tasks on Care team`,
  );
  assert.equal(
    resolveCircleInboxViewForThread('care_transition', 'open', role),
    'care_transition',
    `${role}: keep Tasks on Everybody`,
  );
  assert.equal(
    resolveCircleInboxViewForThread('drop_ins', 'restricted', role),
    'drop_ins',
  );
  assert.equal(
    resolveCircleInboxViewForThread('visit_captures', 'open', role),
    'visit_captures',
  );
  assert.equal(
    resolveCircleInboxViewForThread('discussion', 'restricted', role),
    'discussion',
  );
  assert.equal(
    resolveCircleInboxViewForThread('appointments', 'open', role),
    'appointments',
    `${role}: appointments stay on Everybody`,
  );
  assert.equal(
    resolveCircleInboxViewForThread('appointments', 'restricted', role),
    'discussion',
    `${role}: appointments fall back to Discussion on Care team`,
  );
}

assert.equal(
  circlePostInboxViewsForMember('open', friend).includes('care_transition'),
  false,
);
assert.equal(
  circlePostInboxViewsForMember('open', friend).includes('appointments'),
  false,
);

assert.equal(
  circlePostCategory({ postKind: 'doctor_visit', text: 'Doctor visit' } as CircleMemberThreadPost),
  'visit_captures',
);
assert.equal(
  circlePostCategory({ postKind: 'question_session', text: 'Questions' } as CircleMemberThreadPost),
  'visit_captures',
);

const ownDoctorVisit = {
  postKind: 'doctor_visit',
  authorUid: 'proxy-1',
  createdAt: 100,
} as CircleMemberThreadPost;
const ownRecording = {
  postKind: 'visit_capture',
  authorUid: 'proxy-1',
  createdAt: 100,
} as CircleMemberThreadPost;

assert.equal(isCirclePostUnread(ownDoctorVisit, 'proxy-1', 0), true);
assert.equal(isCirclePostUnread(ownDoctorVisit, 'proxy-1', 100), false);
assert.equal(isCirclePostUnread(ownDoctorVisit, 'caregiver-2', 0), true);
assert.equal(isCirclePostUnread(ownRecording, 'proxy-1', 0), false);
assert.equal(isCirclePostUnread(ownRecording, 'caregiver-2', 0), true);

console.log('circlePostInboxViews audience-folder persistence ok');
