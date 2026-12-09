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

const afterHospital = setRemoteAppMode(afterIcu, 'hospital');
assert.equal(afterHospital.logoLongPressOpensSettings, false);

const afterDailyLife = setRemoteAppMode(afterHospital, 'user');
assert.equal(afterDailyLife.appMode, 'user');
assert.equal(afterDailyLife.logoLongPressOpensSettings, true);

console.log('logo hold remote settings ok');
