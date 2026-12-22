import { Module } from '@nestjs/common';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { OpportunityCreateOnePreQueryHook } from 'src/modules/opportunity/query-hooks/opportunity-create-one.pre-query-hook';
import { OpportunityOfferNumberService } from 'src/modules/opportunity/services/opportunity-offer-number.service';

@Module({
  imports: [CacheLockModule, PermissionsModule],
  providers: [OpportunityOfferNumberService, OpportunityCreateOnePreQueryHook],
})
export class OpportunityQueryHookModule {}
