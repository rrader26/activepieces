import { createAction, PieceAuth, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, httpClient, HttpMethod } from '@activepieces/pieces-common';
import { collectionsCommon } from '../common';

export const createRecords = createAction({
  name: 'collections-create-records',
  displayName: 'Create Record(s)',
  description: 'Insert one or more new records to a collection.',
  auth: PieceAuth.None(),
  props: {
    collection_name: collectionsCommon.collection_name,
    values: Property.DynamicProperties({
      displayName: 'Records',
      description: 'The records to create.',
      required: true,
      refreshers: ['collection_name'],
      props: async ({ collection_name }, context) => {
        const collectionName = collection_name as unknown as string;
        if ((collectionName ?? '').toString().length === 0) {
          return {};
        }
        
        const fields = await collectionsCommon.createFieldProperties({ collectionName, context });
        if ('markdown' in fields) {
          return fields;
        }

        return {
          values: Property.Array({
            displayName: 'Records',
            description: 'Add one or more records to insert',
            required: true,
            properties: fields,
          }),
        };
      },
    }),
  },
  async run(context) {
    const { collection_name, values } = context.propsValue;
    const records = values['values'] || [];

    // Create records one by one (collections API might support batch, but we'll do one at a time for now)
    const createdRecords = [];
    for (const record of records) {
      const cleanedRecord = Object.fromEntries(
        Object.entries(record).filter(([_, value]) => value !== null && value !== undefined && value !== '')
      );

      const response = await httpClient.sendRequest({
        method: HttpMethod.POST,
        url: `${context.server.apiUrl}v1/collections/${collection_name}/records`,
        body: cleanedRecord,
        authentication: {
          type: AuthenticationType.BEARER_TOKEN,
          token: context.server.token,
        },
        retries: 5,
      });

      createdRecords.push(collectionsCommon.formatRecord(response.body));
    }

    return createdRecords;
  },
});


