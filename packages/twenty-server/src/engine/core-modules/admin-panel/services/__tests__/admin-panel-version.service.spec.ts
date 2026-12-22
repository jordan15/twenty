import { AdminPanelVersionService } from 'src/engine/core-modules/admin-panel/services/admin-panel-version.service';

describe('AdminPanelVersionService', () => {
  it('does not call Docker Hub when the version check is off', async () => {
    const getHttpClient = jest.fn();
    const config: Record<string, unknown> = {
      APP_VERSION: '2.74.0',
      IS_LATEST_VERSION_CHECK_ENABLED: false,
    };
    const service = new AdminPanelVersionService(
      ...([
        { get: (key: string) => config[key] },
        { getHttpClient },
      ] as unknown as ConstructorParameters<typeof AdminPanelVersionService>),
    );

    expect(await service.getVersionInfo()).toEqual({
      currentVersion: '2.74.0',
      latestVersion: null,
    });
    expect(getHttpClient).toHaveBeenCalledTimes(0);
  });
});
