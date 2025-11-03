import { PiecesSource } from '@activepieces/server-shared'
import { LocalPieceManager } from './development/local-piece-manager'
import { PieceManager } from './piece-manager'
import { RegistryPieceManager } from './production/registry-piece-manager'

const pieceManagerVariant: Record<PiecesSource, new () => PieceManager> = {
    [PiecesSource.FILE]: LocalPieceManager,
    [PiecesSource.DB]: RegistryPieceManager,
}

const normalizePiecesSource = (source: PiecesSource | string): PiecesSource => {
    const sourceStr = String(source).toUpperCase()
    if (sourceStr === 'DATABASE') {
        return PiecesSource.DB
    }
    if (sourceStr === 'FILE' || sourceStr === PiecesSource.FILE) {
        return PiecesSource.FILE
    }
    if (sourceStr === 'DB' || sourceStr === PiecesSource.DB) {
        return PiecesSource.DB
    }
    // Default to DB if unknown
    return PiecesSource.DB
}

const getPieceManager = (source: PiecesSource | string): PieceManager => {
    const normalizedSource = normalizePiecesSource(source)
    if (!pieceManagerVariant[normalizedSource]) {
        throw new Error(`Unknown pieces source: ${source} (normalized: ${normalizedSource})`)
    }
    return new pieceManagerVariant[normalizedSource]()
}

export const pieceManager = (source: PiecesSource | string) => getPieceManager(source)
