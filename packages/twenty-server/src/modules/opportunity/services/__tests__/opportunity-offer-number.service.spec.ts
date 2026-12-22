import { FieldMetadataType, type ObjectRecord } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import {
  type ORMWorkspaceContext,
  withWorkspaceContext,
} from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { OpportunityOfferNumberService } from 'src/modules/opportunity/services/opportunity-offer-number.service';

const OPPORTUNITY_OBJECT_ID = 'opportunity-object-id';

const USER_AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
  workspaceMember: { name: { firstName: 'Élodie', lastName: 'Martin' } },
} as unknown as WorkspaceAuthContext;

const buildService = (savedOfferNumbers: (string | null)[]) => {
  const cache = new Map<string, unknown>();
  let lockQueue: Promise<unknown> = Promise.resolve();

  const queryBuilder = {
    setFindOptions: jest.fn(),
    withDeleted: jest.fn(),
    getMany: jest.fn(async () =>
      savedOfferNumbers.map((nOffre) => ({ nOffre })),
    ),
  };
  const workspaceOrmManager = {
    executeInWorkspaceContext: (callback: () => Promise<unknown>) =>
      withWorkspaceContext(
        {
          objectIdByNameSingular: { opportunity: OPPORTUNITY_OBJECT_ID },
          permissionsPrincipals: {},
          flatFieldMetadataMaps: {
            byUniversalIdentifier: {
              offerNumber: {
                objectMetadataId: OPPORTUNITY_OBJECT_ID,
                label: 'N° Offre',
                name: 'nOffre',
                type: FieldMetadataType.TEXT,
                isActive: true,
              },
            },
          },
        } as unknown as ORMWorkspaceContext,
        callback,
      ),
    getRepositoryWithoutPermissionChecks: () => ({
      createQueryBuilder: () => queryBuilder,
    }),
  };
  const cacheLockService = {
    withLock: (callback: () => Promise<unknown>) => {
      const result = lockQueue.then(callback);

      lockQueue = result;

      return result;
    },
  };
  const recordPermissionsReadService = {
    assertCanRunOperationOrThrow: jest.fn(),
  };
  const cacheStorageService = {
    get: async (key: string) => cache.get(key),
    set: async (key: string, value: unknown) => {
      cache.set(key, value);
    },
  };

  const service = new OpportunityOfferNumberService(
    ...([
      workspaceOrmManager,
      cacheLockService,
      recordPermissionsReadService,
      cacheStorageService,
    ] as unknown as ConstructorParameters<
      typeof OpportunityOfferNumberService
    >),
  );

  return { service, recordPermissionsReadService };
};

describe('OpportunityOfferNumberService', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 9, 9));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('assigns the number that follows the highest one of the year', async () => {
    const { service } = buildService(['2641-JG-270', '2541-AB-900', null]);

    expect(
      await service.withOfferNumber({
        authContext: USER_AUTH_CONTEXT,
        data: { name: 'Deal', nOffre: '' } as Partial<ObjectRecord>,
      }),
    ).toEqual({ name: 'Deal', nOffre: '2641-EM-271' });
  });

  it('gives different numbers to creations that are not saved yet', async () => {
    const { service } = buildService(['2641-JG-270']);

    const createdOpportunities = await Promise.all(
      [1, 2, 3].map(() =>
        service.withOfferNumber({
          authContext: USER_AUTH_CONTEXT,
          data: {} as Partial<ObjectRecord>,
        }),
      ),
    );

    expect(createdOpportunities.map(({ nOffre }) => nOffre)).toEqual([
      '2641-EM-271',
      '2641-EM-272',
      '2641-EM-273',
    ]);
  });

  it('keeps a number typed by the user', async () => {
    const { service } = buildService([]);
    const data: Partial<ObjectRecord> = { nOffre: '2601-JG-150' };

    expect(
      await service.withOfferNumber({ authContext: USER_AUTH_CONTEXT, data }),
    ).toEqual(data);
  });

  it('assigns nothing when the user cannot write the field', async () => {
    const { service, recordPermissionsReadService } = buildService([]);
    const data: Partial<ObjectRecord> = { name: 'Deal' };

    recordPermissionsReadService.assertCanRunOperationOrThrow.mockRejectedValue(
      new PermissionsException(
        'Permission denied',
        PermissionsExceptionCode.PERMISSION_DENIED,
      ),
    );

    expect(
      await service.withOfferNumber({ authContext: USER_AUTH_CONTEXT, data }),
    ).toEqual(data);
  });

  it('assigns nothing to a creation made with an API key', async () => {
    const { service } = buildService([]);
    const data: Partial<ObjectRecord> = { name: 'Deal' };

    expect(
      await service.withOfferNumber({
        authContext: {
          type: 'apiKey',
          workspace: { id: 'workspace-id' },
        } as unknown as WorkspaceAuthContext,
        data,
      }),
    ).toEqual(data);
  });
});
