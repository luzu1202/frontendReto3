import '@warp-drive/ember/install';
import Application from 'frontend-reto3/app';
import config from 'frontend-reto3/config/environment';
import * as QUnit from 'qunit';
import { setApplication } from '@ember/test-helpers';
import { setup } from 'qunit-dom';
import { resetAuthFixtures } from 'frontend-reto3/utils/api-fixtures';
import { start as qunitStart, setupEmberOnerrorValidation } from 'ember-qunit';

function resetAuthentication() {
  resetAuthFixtures();
  for (const key of [
    'brasa_token',
    'brasa_dev_token_v1',
    'brasa_prod_token_v1',
  ]) {
    sessionStorage.removeItem(key);
  }
}

export function start() {
  setApplication(Application.create(config.APP));

  setup(QUnit.assert);
  setupEmberOnerrorValidation();

  QUnit.hooks.beforeEach(resetAuthentication);
  QUnit.hooks.afterEach(resetAuthentication);

  qunitStart();
}
