import { CreateCompanyService } from 'src/modules/contact-creation-manager/services/create-company.service';

const buildService = ({
  isCompanyInfoLookupAllowed,
}: {
  isCompanyInfoLookupAllowed: boolean;
}) => {
  const httpGet = jest.fn(async () => ({
    data: { name: 'Acme Corporation', city: 'Paris' },
  }));
  const save = jest.fn(async (companies: { name: string }[]) =>
    companies.map((company, index) => ({ ...company, id: `company-${index}` })),
  );
  const queryBuilder = {
    where: () => queryBuilder,
    withDeleted: () => queryBuilder,
    getMany: async () => [],
  };
  const workspaceOrmManager = {
    executeInWorkspaceContext: (callback: () => Promise<unknown>) => callback(),
    getRepositoryWithoutPermissionChecks: () => ({
      find: async () => [],
      maximum: async () => 0,
      createQueryBuilder: () => queryBuilder,
      save,
      updateMany: async () => ({ raw: [] }),
    }),
  };

  const service = new CreateCompanyService(
    ...([
      workspaceOrmManager,
      { getHttpClient: () => ({ get: httpGet }) },
      { get: () => isCompanyInfoLookupAllowed },
    ] as unknown as ConstructorParameters<typeof CreateCompanyService>),
  );

  return { service, httpGet, save };
};

const COMPANY_TO_CREATE = {
  domainName: 'acme.com',
  createdBySource: 'EMAIL',
  createdByContext: { provider: 'google' },
} as unknown as Parameters<
  CreateCompanyService['createOrRestoreCompanies']
>[0][number];

describe('CreateCompanyService', () => {
  it('names the company from its domain without any request when lookups are off', async () => {
    const { service, httpGet, save } = buildService({
      isCompanyInfoLookupAllowed: false,
    });

    await service.createOrRestoreCompanies([COMPANY_TO_CREATE], 'workspace-id');

    expect(httpGet).toHaveBeenCalledTimes(0);
    expect(save.mock.calls[0][0][0].name).toBe('Acme');
  });

  it('uses the looked up name when lookups are on', async () => {
    const { service, httpGet, save } = buildService({
      isCompanyInfoLookupAllowed: true,
    });

    await service.createOrRestoreCompanies([COMPANY_TO_CREATE], 'workspace-id');

    expect(httpGet).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0][0].name).toBe('Acme Corporation');
  });
});
