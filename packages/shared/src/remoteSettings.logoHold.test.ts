import assert from 'node:assert/strict';
import {
  REMOTE_FEATURE_TOGGLES,
  getRemoteSettingValue,
  isRemoteSettingsCustomized,
  setRemoteAppMode,
  setRemoteSettingValue,
  type PatientRemoteSettingsDoc,
} from './remoteSettings.ts';

const base: PatientRemoteSettingsDoc = {
  patientId: 'p1',
  updatedAt: 1,
  updatedByUid: 'proxy',
  updatedByName: 'Proxy',
  source: 'circle',
  appMode: 'hospital',
};

const settingsIndex = REMOTE_FEATURE_TOGGLES.findIndex((item) => item.path === 'showSettingsInSidebar');
const logoIndex = REMOTE_FEATURE_TOGGLES.findIndex((item) => item.path === 'logoLongPressOpensSettings');
assert.equal(logoIndex, settingsIndex + 1, 'logo hold sits directly under Settings');

assert.equal(getRemoteSettingValue(base, 'logoLongPressOpensSettings'), true);

const hospitalDefaults = setRemoteAppMode(base, 'hospital');
assert.equal(hospitalDefaults.logoLongPressOpensSettings, true);
assert.equal(isRemoteSettingsCustomized(hospitalDefaults), false);

const turnedOff = setRemoteSettingValue(hospitalDefaults, 'logoLongPressOpensSettings', false);
assert.equal(isRemoteSettingsCustomized(turnedOff), true);
assert.equal(turnedOff.logoLongPressOpensSettings, false);
assert.equal(getRemoteSettingValue(turnedOff, 'logoLongPressOpensSettings'), false);

const afterIcu = setRemoteAppMode(turnedOff, 'intensive_care');
assert.equal(afterIcu.logoLongPressOpensSettings, false);
assert.equal(afterIcu.appMode, 'intensive_care');
assert.equal(afterIcu.contentFontSize, 'large');
assert.equal(afterIcu.showAlertButton, true);
assert.equal(afterIcu.showAttentionButton, true);
assert.equal(afterIcu.detectEngagementNeed, false);
assert.equal(afterIcu.useAiAssistant, true);
assert.equal(hospitalDefaults.contentFontSize, 'medium');
assert.equal(hospitalDefaults.showQuickSettings, true);
assert.equal(hospitalDefaults.detectEngagementNeed, true);
assert.equal(hospitalDefaults.featuresVisibility?.schedule, false);
assert.equal(hospitalDefaults.useAiAssistant, true);
assert.equal(hospitalDefaults.dashboardLayout?.preset, undefined);

const afterHospital = setRemoteAppMode(afterIcu, 'hospital');
assert.equal(afterHospital.logoLongPressOpensSettings, false);

const afterDailyLife = setRemoteAppMode(afterHospital, 'user');
assert.equal(afterDailyLife.appMode, 'user');
assert.equal(afterDailyLife.logoLongPressOpensSettings, true);
assert.equal(afterDailyLife.contentFontSize, 'medium');
assert.equal(afterDailyLife.speakOnSelection, false);
assert.equal(afterDailyLife.detectEngagementNeed, true);
assert.equal(afterDailyLife.featuresVisibility?.journeyDiary, true);
assert.equal(afterDailyLife.journeyDiary?.allowViewSharedEntries, true);
assert.equal(afterDailyLife.useAiAssistant, true);

const icuMinimal = setRemoteAppMode(
  { ...hospitalDefaults, intensiveCareExperience: 'minimal_focus' },
  'intensive_care',
);
assert.equal(icuMinimal.intensiveCareExperience, 'minimal_focus');
assert.equal(icuMinimal.showAlertButton, false);
assert.equal(icuMinimal.showAttentionButton, false);
assert.equal(icuMinimal.featuresVisibility?.intensiveCarePainAssessment, false);
assert.equal(icuMinimal.featuresVisibility?.intensiveCareDoctorQuickAnswers, false);

assert.equal(getRemoteSettingValue(base, 'doctorVisitEnabled'), true);
assert.equal(hospitalDefaults.doctorVisitEnabled, true);
assert.equal(getRemoteSettingValue({ ...base, appMode: 'user' }, 'doctorVisitEnabled'), false);

const doctorOff = setRemoteSettingValue(hospitalDefaults, 'doctorVisitEnabled', false);
assert.equal(doctorOff.doctorVisitEnabled, false);
assert.equal(isRemoteSettingsCustomized(doctorOff), true);
const doctorBackOnInIcu = setRemoteAppMode(doctorOff, 'intensive_care');
assert.equal(doctorBackOnInIcu.doctorVisitEnabled, true);
const doctorDailyLife = setRemoteAppMode(doctorBackOnInIcu, 'user');
assert.equal(doctorDailyLife.doctorVisitEnabled, false);
const doctorExplicitOn = setRemoteSettingValue(doctorDailyLife, 'doctorVisitEnabled', true);
assert.equal(getRemoteSettingValue(doctorExplicitOn, 'doctorVisitEnabled'), true);
assert.equal(setRemoteAppMode(doctorExplicitOn, 'hospital').doctorVisitEnabled, true);

console.log('logo hold remote settings ok');
