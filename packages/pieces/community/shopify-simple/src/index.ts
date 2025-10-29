import { createPiece } from '@activepieces/pieces-framework';
import { PieceCategory } from '@activepieces/shared';

export const shopifySimple = createPiece({
  displayName: 'Shopify Simple',
  description: 'A simple Shopify piece for testing',
  logoUrl: 'https://cdn.activepieces.com/pieces/shopify.png',
  authors: ['test'],
  categories: [PieceCategory.COMMERCE],
  minimumSupportedRelease: '0.30.0',
  auth: undefined,
  actions: [],
  triggers: [],
});

