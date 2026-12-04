import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../db/schema.js';
import { SettingsController } from '../controllers/settingsController.js';

function createMockRes() {
  let statusCode = 200;
  let body: any = null;
  const res: any = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(data: any) {
      body = data;
      return res;
    },
  };
  return { res, getStatus: () => statusCode, getBody: () => body };
}

describe('UI Design Admin Setting', () => {
  before(() => {
    initializeDatabase();
  });

  it('forbids non-admins from updating UI design', async () => {
    const mock = createMockRes();
    await SettingsController.updateUiDesign(
      { user: { role: 'user' }, body: { uiDesign: 'precision' } } as any,
      mock.res
    );
    assert.equal(mock.getStatus(), 403);
  });

  it('rejects invalid UI design values', async () => {
    const mock = createMockRes();
    await SettingsController.updateUiDesign(
      { user: { role: 'admin' }, body: { uiDesign: 'neon' } } as any,
      mock.res
    );
    assert.equal(mock.getStatus(), 400);
  });

  it('allows admin to switch between precision and classic UI design', async () => {
    const setPrecision = createMockRes();
    await SettingsController.updateUiDesign(
      { user: { role: 'admin' }, body: { uiDesign: 'precision' } } as any,
      setPrecision.res
    );
    assert.equal(setPrecision.getStatus(), 200);
    assert.equal(setPrecision.getBody().uiDesign, 'precision');

    const getRes = createMockRes();
    await SettingsController.getUiDesign({} as any, getRes.res);
    assert.equal(getRes.getStatus(), 200);
    assert.equal(getRes.getBody().uiDesign, 'precision');

    // Switch navLayout to topbar and back to sidebar
    const setTopbar = createMockRes();
    await SettingsController.updateUiDesign(
      { user: { role: 'admin' }, body: { navLayout: 'topbar' } } as any,
      setTopbar.res
    );
    assert.equal(setTopbar.getStatus(), 200);
    assert.equal(setTopbar.getBody().navLayout, 'topbar');

    // Restore classic & sidebar defaults
    const setClassic = createMockRes();
    await SettingsController.updateUiDesign(
      { user: { role: 'admin' }, body: { uiDesign: 'classic', navLayout: 'sidebar' } } as any,
      setClassic.res
    );
    assert.equal(setClassic.getStatus(), 200);
    assert.equal(setClassic.getBody().uiDesign, 'classic');
    assert.equal(setClassic.getBody().navLayout, 'sidebar');
  });
});
