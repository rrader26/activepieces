import { createAction, PieceAuth, Property } from '@activepieces/pieces-framework';
import { collectionsCommon } from '../common';
import { AuthenticationType, httpClient, HttpMethod } from '@activepieces/pieces-common';

export const getRecord = createAction({
  name: 'collections-get-record',
  displayName: 'Get Record',
  description: 'Get single record by its id.',
  auth: PieceAuth.None(),
  props: {
    collection_name: collectionsCommon.collection_name,
    record_id: collectionsCommon.record_id,
  },
  async run(context) {
    const { collection_name, record_id } = context.propsValue;

    const response = await httpClient.sendRequest({
      method: HttpMethod.GET,
      url: `${context.server.apiUrl}v1/collections/${collection_name}/records/${record_id}`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: context.server.token,
      },
      retries: 5,
    });

    return collectionsCommon.formatRecord(response.body);
  },
});


