import { Injectable } from '@nestjs/common';

import { type WorkspacePreQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';
import { type CreateOneResolverArgs } from 'src/engine/api/graphql/workspace-resolver-builder/interfaces/workspace-resolvers-builder.interface';

import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { OpportunityOfferNumberService } from 'src/modules/opportunity/services/opportunity-offer-number.service';

@Injectable()
@WorkspaceQueryHook('opportunity.createOne')
export class OpportunityCreateOnePreQueryHook
  implements WorkspacePreQueryHookInstance
{
  constructor(
    private readonly opportunityOfferNumberService: OpportunityOfferNumberService,
  ) {}

  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: CreateOneResolverArgs,
  ): Promise<CreateOneResolverArgs> {
    // An upsert can match an existing opportunity, whose number must not change.
    if (payload.upsert === true) {
      return payload;
    }

    return {
      ...payload,
      data: await this.opportunityOfferNumberService.withOfferNumber({
        authContext,
        data: payload.data,
      }),
    };
  }
}
