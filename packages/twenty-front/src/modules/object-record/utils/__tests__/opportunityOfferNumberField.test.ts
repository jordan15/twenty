import {
  FieldMetadataType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import {
  findOpportunityOfferNumberField,
  includeOpportunityOfferNumberFieldInRecordForm,
} from '@/object-record/utils/opportunityOfferNumberField';

describe('findOpportunityOfferNumberField', () => {
  it('finds an active text field labeled N° Offre or Numéro d’offre', () => {
    expect(
      findOpportunityOfferNumberField({
        fields: [
          {
            label: 'N° Offre',
            name: 'nOffre',
            type: FieldMetadataType.TEXT,
            isActive: true,
          },
        ],
      })?.name,
    ).toBe('nOffre');

    expect(
      findOpportunityOfferNumberField({
        fields: [
          {
            label: "Numéro d'offre",
            name: 'numeroDOffre',
            type: FieldMetadataType.TEXT,
            isActive: true,
          },
        ],
      })?.name,
    ).toBe('numeroDOffre');
  });

  it('ignores an inactive field and a field on another type', () => {
    expect(
      findOpportunityOfferNumberField({
        fields: [
          {
            label: 'N° Offre',
            name: 'nOffre',
            type: FieldMetadataType.TEXT,
            isActive: false,
          },
          {
            label: 'N° Offre',
            name: 'nOffreNumber',
            type: FieldMetadataType.NUMBER,
            isActive: true,
          },
          undefined,
        ],
      }),
    ).toBeUndefined();
  });
});

describe('includeOpportunityOfferNumberFieldInRecordForm', () => {
  const offerNumberField = {
    id: 'offer-number-field-id',
    label: "N° d'offre",
    name: 'nDOffre',
    type: FieldMetadataType.TEXT,
    isActive: true,
  };
  const nameField = {
    id: 'name-field-id',
    label: 'Name',
    name: 'name',
    type: FieldMetadataType.TEXT,
    isActive: true,
  };

  it('puts the offer number first when the creation form omits it', () => {
    expect(
      includeOpportunityOfferNumberFieldInRecordForm({
        objectNameSingular: StandardObjectNameSingular.Opportunity,
        fieldMetadataItems: [nameField, offerNumberField],
        recordFormFieldMetadataItems: [nameField],
      }).map((field) => field.name),
    ).toEqual(['nDOffre', 'name']);
  });

  it('leaves another object form unchanged', () => {
    expect(
      includeOpportunityOfferNumberFieldInRecordForm({
        objectNameSingular: StandardObjectNameSingular.Company,
        fieldMetadataItems: [nameField, offerNumberField],
        recordFormFieldMetadataItems: [nameField],
      }),
    ).toEqual([nameField]);
  });
});
