import { createAction, PieceAuth, Property } from '@activepieces/pieces-framework';
import { collectionsCommon } from '../common';
import { AuthenticationType, httpClient, HttpMethod } from '@activepieces/pieces-common';
import qs from 'qs';

export const findRecords = createAction({
  name: 'collections-find-records',
  displayName: 'Find Records',
  description: 'Find records in a collection with filters.',
  auth: PieceAuth.None(),
  props: {
    collection_name: collectionsCommon.collection_name,
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of records to return (default: 100).',
      required: false,
    }),
    where: Property.Json({
      displayName: 'Where (Filter)',
      description: 'Filter conditions as JSON object (e.g., {"fieldName": "value"}).',
      required: false,
    }),
    order: Property.Json({
      displayName: 'Order',
      description: 'Sort order as JSON object (e.g., {"fieldName": "ASC"} or {"fieldName": "DESC"}).',
      required: false,
    }),
  },
  async run(context) {
    const { collection_name, limit, where, order } = context.propsValue;

    const queryParams: Record<string, any> = {};
    if (limit) queryParams['limit'] = limit;
    if (where) queryParams['where'] = JSON.stringify(where);
    if (order) queryParams['order'] = JSON.stringify(order);

    const response = await httpClient.sendRequest({
      method: HttpMethod.GET,
      url: `${context.server.apiUrl}v1/collections/${collection_name}/records?${qs.stringify(queryParams)}`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: context.server.token,
      },
      retries: 5,
    });

    const records = response.body.data || response.body.records || [];
    return records.map(collectionsCommon.formatRecord);
  },
});

