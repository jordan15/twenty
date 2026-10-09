import { UseFilters, UseGuards } from '@nestjs/common';
import { Int, Query } from '@nestjs/graphql';

import { CoreResolver } from 'src/engine/api/graphql/graphql-config/decorators/core-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { OpportunityOfferNumberSequenceService } from 'src/modules/opportunity/services/opportunity-offer-number-sequence.service';

@CoreResolver()
@UseFilters(AuthGraphqlApiExceptionFilter)
export class OpportunityOfferNumberResolver {
  constructor(
    private readonly opportunityOfferNumberSequenceService: OpportunityOfferNumberSequenceService,
  ) {}

  @Query(() => Int)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: true,
          workspaceAgnostic: false,
        },
        apiKey: false,
        oauthClient: false,
        application: false,
      },
      requiredPermissionFlags: [],
    }),
    CustomPermissionGuard,
  )
  async opportunityOfferNumberSequence(): Promise<number> {
    return this.opportunityOfferNumberSequenceService.getNextSequence();
  }
}
