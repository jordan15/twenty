import {
  FieldMetadataType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

// Same labels as the server matcher that reads this field from email subjects.
const NORMALIZED_OPPORTUNITY_OFFER_NUMBER_FIELD_LABELS = new Set([
  'noffre',
  'ndoffre',
  'ndeloffre',
  'numerodoffre',
  'numerodeloffre',
  'numerooffre',
]);

const normalizeFieldLabel = (label: string): string =>
  label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();

export type OpportunityOfferNumberField = {
  id?: string;
  label: string;
  name: string;
  type: string;
  isActive?: boolean | null;
  isUIEditable?: boolean | null;
};

export const findOpportunityOfferNumberField = ({
  fields,
}: {
  fields: ReadonlyArray<OpportunityOfferNumberField | undefined>;
}): OpportunityOfferNumberField | undefined =>
  fields.find(
    (field) =>
      isDefined(field) &&
      field.isActive &&
      field.type === FieldMetadataType.TEXT &&
      NORMALIZED_OPPORTUNITY_OFFER_NUMBER_FIELD_LABELS.has(
        normalizeFieldLabel(field.label),
      ) &&
      field.isUIEditable !== false,
  );

export const includeOpportunityOfferNumberFieldInRecordForm = <
  TField extends OpportunityOfferNumberField & { id: string },
>({
  objectNameSingular,
  fieldMetadataItems,
  recordFormFieldMetadataItems,
}: {
  objectNameSingular: string;
  fieldMetadataItems: readonly TField[];
  recordFormFieldMetadataItems: readonly TField[];
}): TField[] => {
  if (objectNameSingular !== StandardObjectNameSingular.Opportunity) {
    return [...recordFormFieldMetadataItems];
  }

  const offerNumberFieldName = findOpportunityOfferNumberField({
    fields: fieldMetadataItems,
  })?.name;
  const offerNumberField = fieldMetadataItems.find(
    (fieldMetadataItem) => fieldMetadataItem.name === offerNumberFieldName,
  );

  if (
    !isDefined(offerNumberField) ||
    recordFormFieldMetadataItems.some(
      (fieldMetadataItem) => fieldMetadataItem.id === offerNumberField.id,
    )
  ) {
    return [...recordFormFieldMetadataItems];
  }

  return [offerNumberField, ...recordFormFieldMetadataItems];
};
