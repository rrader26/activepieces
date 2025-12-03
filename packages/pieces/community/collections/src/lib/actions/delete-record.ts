import { createAction, PieceAuth, Property } from '@activepieces/pieces-framework';
import { collectionsCommon } from '../common';
import { AuthenticationType, httpClient, HttpMethod } from '@activepieces/pieces-common';

export const deleteRecord = createAction({
  name: 'collections-delete-record',
  displayName: 'Delete Record(s)',
  description: 'Delete record(s) from a collection',
  auth: PieceAuth.None(),
  props: {
    collection_name: collectionsCommon.collection_name,
    records_ids: Property.Array({
      displayName: 'Records IDs',
      required: true,
      description: 'The IDs of the records to delete'
    }),
  },
  async run(context) {
    const { collection_name, records_ids } = context.propsValue;

    // Delete records one by one (collections API might support batch, but we'll do one at a time for now)
    for (const recordId of records_ids) {
      await httpClient.sendRequest({
        method: HttpMethod.DELETE,
        url: `${context.server.apiUrl}v1/collections/${collection_name}/records/${recordId}`,
        authentication: {
          type: AuthenticationType.BEARER_TOKEN,
          token: context.server.token,
        },
        retries: 5,
      });
    }

    return {
      success: true,
      deletedCount: records_ids.length
    };
  },
});


