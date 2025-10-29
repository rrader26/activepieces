import { createPiece } from '@activepieces/pieces-framework';
import { PieceCategory } from '@activepieces/shared';

export const testPiece = createPiece({
  displayName: 'Test Piece',
  description: 'A simple test piece',
  logoUrl: 'https://cdn.activepieces.com/pieces/test.png',
  authors: ['test'],
  categories: [PieceCategory.CORE],
  minimumSupportedRelease: '0.30.0',
  auth: undefined,
  actions: [],
  triggers: [],
});

export default testPiece;

