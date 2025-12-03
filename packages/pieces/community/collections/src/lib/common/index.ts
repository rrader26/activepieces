import { AuthenticationType, httpClient, HttpMethod } from "@activepieces/pieces-common";
import { DynamicPropsValue, Property } from "@activepieces/pieces-framework";
import { MarkdownVariant } from "@activepieces/shared";
import qs from 'qs';

type Collection = {
  name: string;
  label?: string;
  description?: string;
  fields: Array<{
    name: string;
    type: string;
    label?: string;
    required?: boolean;
  }>;
};

type CollectionRecord = {
  id: string;
  created: string;
  updated: string;
  [key: string]: any;
};

export const collectionsCommon = {
  collection_name: Property.Dropdown({
    displayName: 'Collection Name',
    required: true,
    refreshers: [],
    refreshOnSearch: true,
    options: async (_propsValue, context) => {
      try {
        const collections = await fetchAllCollections(context);
        if (!Array.isArray(collections) || collections.length === 0) {
          return {
            options: [],
            disabled: true,
            placeholder: 'No collections found. Please create a collection first.',
          };
        }
        return {
          options: collections.map((collection: Collection) => ({ 
            label: collection.label || collection.name, 
            value: collection.name 
          })),
        };
      } catch (e) {
        console.error('Error fetching collections:', e);
        return {
          options: [],
          disabled: true,
          placeholder: 'Error loading collections. Please try again.',
        };
      }
    },
  }),

  record_id: Property.ShortText({
    displayName: 'Record ID',
    description: 'The ID of the record to do the action on.',
    required: true,
  }),

  async getCollectionFields({ collectionName, context }: { collectionName: string, context: { server: { apiUrl: string, token: string } } }) {
    const response = await httpClient.sendRequest({
      method: HttpMethod.GET,
      url: `${context.server.apiUrl}v1/collections/${collectionName}`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: context.server.token,
      },
    });

    const collection = response.body as Collection;
    return collection.fields || [];
  },

  async createFieldProperties({ collectionName, context }: { collectionName: string, context: { server: { apiUrl: string, token: string } } }): Promise<DynamicPropsValue> {
    const fields: DynamicPropsValue = {};

    try {
      const collectionFields = await this.getCollectionFields({ collectionName, context });
      if (!Array.isArray(collectionFields) || collectionFields.length === 0) {
        fields['markdown'] = Property.MarkDown({
          value: `We couldn't find any fields in the selected collection. Please add fields to the collection first.`,
          variant: MarkdownVariant.INFO,
        });
        return fields;
      }

      for (const field of collectionFields) {
        const description = `Type: ${field.type}${field.required ? ' (required)' : ''}`;

        switch (field.type) {
          case 'number':
          case 'integer':
          case 'float':
            fields[field.name] = Property.Number({
              displayName: field.label || field.name,
              description,
              required: field.required || false,
            });
            break;
          case 'boolean':
            fields[field.name] = Property.Checkbox({
              displayName: field.label || field.name,
              description,
              required: field.required || false,
            });
            break;
          case 'date':
          case 'datetime':
            fields[field.name] = Property.DateTime({
              displayName: field.label || field.name,
              description,
              required: field.required || false,
            });
            break;
          case 'json':
          case 'jsonb':
            fields[field.name] = Property.Json({
              displayName: field.label || field.name,
              description,
              required: field.required || false,
            });
            break;
          case 'array':
            fields[field.name] = Property.Array({
              displayName: field.label || field.name,
              description,
              required: field.required || false,
            });
            break;
          default:
            fields[field.name] = Property.ShortText({
              displayName: field.label || field.name,
              description,
              required: field.required || false,
              defaultValue: '',
            });
            break;
        }
      }

      return fields;
    } catch (e) {
      console.error('Error fetching fields:', e);
      fields['markdown'] = Property.MarkDown({
        value: `We couldn't find any fields in the selected collection. Please add fields to the collection first.`,
        variant: MarkdownVariant.INFO,
      });

      return fields;
    }
  },

  async createWebhook({
    collectionName,
    events,
    webhookUrl,
    flowId,
    server,
  }: {
    collectionName: string;
    events: string[];
    webhookUrl: string;
    flowId: string;
    server: { apiUrl: string, token: string };
  }) {
    const request = {
      events,
      webhookUrl,
      flowId,
    };
    const response = await httpClient.sendRequest({
      method: HttpMethod.POST,
      url: `${server.apiUrl}v1/collections/${collectionName}/webhooks`,
      body: request,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: server.token,
      },
    });

    return response.body;
  },

  async deleteWebhook({
    collectionName,
    webhookId,
    server,
  }: {
    collectionName: string;
    webhookId: string;
    server: { apiUrl: string, token: string };
  }) {
    const response = await httpClient.sendRequest({
      method: HttpMethod.DELETE,
      url: `${server.apiUrl}v1/collections/${collectionName}/webhooks/${webhookId}`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: server.token,
      },
    });

    return response.body;
  },

  async getRecentRecords({
    collectionName,
    limit = 5,
    context
  }: {
    collectionName: string,
    limit?: number,
    context: { server: { apiUrl: string, token: string } }
  }) {
    if ((collectionName ?? '').toString().length === 0) {
        throw new Error(JSON.stringify({
            message: 'Please add some records to the collection before testing this trigger'
        }))
    }

    const response = await httpClient.sendRequest({
      method: HttpMethod.GET,
      url: `${context.server.apiUrl}v1/collections/${collectionName}/records?limit=${limit}`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: context.server.token,
      },
    });

    return (response.body.data || []).map(this.formatRecord);
  },

  formatRecord(record: CollectionRecord): CollectionRecord {
    return {
      id: record.id,
      created: record.created,
      updated: record.updated,
      ...Object.fromEntries(
        Object.entries(record).filter(([key]) => !['id', 'created', 'updated'].includes(key))
      ),
    };
  },
};

const fetchAllCollections = async (context: { server: { apiUrl: string, token: string } }): Promise<Collection[]> => {
  const res = await httpClient.sendRequest({
    method: HttpMethod.GET,
    url: `${context.server.apiUrl}v1/collections?limit=100`,
    authentication: {
      type: AuthenticationType.BEARER_TOKEN,
      token: context.server.token,
    },
  });
  const resultBody = res.body as { collections: Collection[]; total: number };
  const collections = [...(resultBody.collections || [])];
  if (!Array.isArray(collections) || collections.length === 0) {
    return [];
  }
  // Note: Collections API might not have pagination yet, but we'll handle it if it does
  return collections;
};


