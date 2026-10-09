import { Module } from '@nestjs/common';

import { OpportunityOfferNumberResolver } from 'src/modules/opportunity/opportunity-offer-number.resolver';
import { OpportunityOfferNumberSequenceService } from 'src/modules/opportunity/services/opportunity-offer-number-sequence.service';

@Module({
  providers: [
    OpportunityOfferNumberResolver,
    OpportunityOfferNumberSequenceService,
  ],
})
export class OpportunityOfferNumberModule {}
