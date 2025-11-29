/**
 * Block System
 * 
 * Drag-and-drop block-based page builder.
 */

// Core
export * from './types'
export * from './block-manager'

// Blocks
export * from './blocks'

// Initialize default blocks
import { registerDefaultBlocks } from './blocks/register-default-blocks'

// Auto-register default blocks
registerDefaultBlocks()

