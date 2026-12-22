import { Injectable } from '@nestjs/common';

import { isNonEmptyString, isString } from '@sniptt/guards';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { findOpportunityOfferNumberFieldName } from 'src/modules/match-participant/utils/find-opportunity-offer-number-field-name.util';
import {
  buildOpportunityOfferNumber,
  buildWorkspaceMemberInitials,
  getOpportunityOfferNumberYearPrefix,
} from 'src/modules/opportunity/utils/build-opportunity-offer-number.util';
import { computeOpportunityOfferNumberSequenceFromOpportunities } from 'src/modules/opportunity/utils/compute-opportunity-offer-number-sequence.util';

// Covers the time between the reservation and the insert that uses it.
const OFFER_NUMBER_RESERVATION_TTL_MS = 60_000;

@Injectable()
export class OpportunityOfferNumberService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly cacheLockService: CacheLockService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    @InjectCacheStorage(CacheStorageNamespace.EngineLock)
    private readonly cacheStorageService: CacheStorageService,
  ) {}

  async withOfferNumber<TData extends Partial<ObjectRecord>>({
    authContext,
    data,
  }: {
    authContext: WorkspaceAuthContext;
    data: TData;
  }): Promise<TData> {
    if (!isUserAuthContext(authContext)) {
      return data;
    }

    const initials = buildWorkspaceMemberInitials(
      authContext.workspaceMember.name,
    );

    if (!isDefined(initials)) {
      return data;
    }

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const { flatFieldMetadataMaps, objectIdByNameSingular } =
        getWorkspaceContext();
      const offerNumberFieldName = findOpportunityOfferNumberFieldName({
        fields: Object.values(flatFieldMetadataMaps.byUniversalIdentifier),
        opportunityObjectId: objectIdByNameSingular.opportunity,
      });

      if (!isDefined(offerNumberFieldName)) {
        return data;
      }

      const enteredOfferNumber: unknown = data[offerNumberFieldName];

      if (
        isString(enteredOfferNumber) &&
        isNonEmptyString(enteredOfferNumber.trim())
      ) {
        return data;
      }

      if (!(await this.canWriteOfferNumber(offerNumberFieldName))) {
        return data;
      }

      const date = new Date();
      const sequence = await this.reserveNextSequence({
        workspaceId: authContext.workspace.id,
        offerNumberFieldName,
        yearPrefix: getOpportunityOfferNumberYearPrefix(date),
      });

      return {
        ...data,
        [offerNumberFieldName]: buildOpportunityOfferNumber({
          date,
          initials,
          sequence,
        }),
      };
    }, authContext);
  }

  private async canWriteOfferNumber(
    offerNumberFieldName: string,
  ): Promise<boolean> {
    const { objectIdByNameSingular, permissionsPrincipals } =
      getWorkspaceContext();

    if (!isDefined(permissionsPrincipals)) {
      return false;
    }

    try {
      await this.recordPermissionsReadService.assertCanRunOperationOrThrow({
        principals: permissionsPrincipals,
        objectMetadataId: objectIdByNameSingular.opportunity,
        operationType: 'create',
        selectedColumns: [],
        updatedColumns: [offerNumberFieldName],
      });

      return true;
    } catch (error) {
      if (error instanceof PermissionsException) {
        return false;
      }

      throw error;
    }
  }

  private async reserveNextSequence({
    workspaceId,
    offerNumberFieldName,
    yearPrefix,
  }: {
    workspaceId: string;
    offerNumberFieldName: string;
    yearPrefix: string;
  }): Promise<number> {
    const key = `opportunity-offer-number:${workspaceId}:${yearPrefix}`;
    const reservationKey = `${key}:last-reserved`;

    return this.cacheLockService.withLock(async () => {
      // The number of a creation that is not committed yet is only visible here.
      const lastReservedSequence =
        await this.cacheStorageService.get<number>(reservationKey);
      const nextSequence = await this.computeNextSequence({
        offerNumberFieldName,
        yearPrefix,
      });
      const sequence = isDefined(lastReservedSequence)
        ? Math.max(nextSequence, lastReservedSequence + 1)
        : nextSequence;

      await this.cacheStorageService.set(
        reservationKey,
        sequence,
        OFFER_NUMBER_RESERVATION_TTL_MS,
      );

      return sequence;
    }, key);
  }

  private async computeNextSequence({
    offerNumberFieldName,
    yearPrefix,
  }: {
    offerNumberFieldName: string;
    yearPrefix: string;
  }): Promise<number> {
    const queryBuilder = this.workspaceOrmManager
      .getRepositoryWithoutPermissionChecks('opportunity')
      .createQueryBuilder('opportunity');

    queryBuilder.setFindOptions({
      select: { id: true, [offerNumberFieldName]: true },
    });
    // A deleted opportunity keeps its number.
    queryBuilder.withDeleted();

    const opportunities = await queryBuilder.getMany<{
      [fieldName: string]: unknown;
    }>();

    return computeOpportunityOfferNumberSequenceFromOpportunities({
      opportunities,
      offerNumberFieldName,
      yearPrefix,
    });
  }
}
