import { createAction, PieceAuth, Property } from '@activepieces/pieces-framework';
import { collectionsCommon } from '../common';
import { AuthenticationType, httpClient, HttpMethod } from '@activepieces/pieces-common';

export const updateRecord = createAction({
  name: 'collections-update-record',
  displayName: 'Update Record',
  description: 'Update values in an existing record',
  auth: PieceAuth.None(),
  props: {
    collection_name: collectionsCommon.collection_name,
    record_id: collectionsCommon.record_id,
    values: Property.DynamicProperties({
      displayName: 'Values',
      description: 'The values to update. Leave empty to keep current value.',
      required: true,
      refreshers: ['collection_name'],
      props: async ({ collection_name }, context) => {
        const collectionName = collection_name as unknown as string;
        if ((collectionName ?? '').toString().length === 0) {
          return {};
        }

        return collectionsCommon.createFieldProperties({ collectionName, context });
      },
    }),
  },
  async run(context) {
    const { collection_name, record_id, values } = context.propsValue;

    const cleanedValues = Object.fromEntries(
      Object.entries(values).filter(([_, value]) => value !== null && value !== undefined && value !== '')
    );

    const response = await httpClient.sendRequest({
      method: HttpMethod.PATCH,
      url: `${context.server.apiUrl}v1/collections/${collection_name}/records/${record_id}`,
      body: cleanedValues,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: context.server.token,
      },
      retries: 5,
    });

    return collectionsCommon.formatRecord(response.body);
  },
});


