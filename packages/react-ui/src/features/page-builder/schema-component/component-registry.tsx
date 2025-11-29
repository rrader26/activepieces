/**
 * Component Registry
 * 
 * Central registry for schema components and decorators.
 */

import React from 'react'
import {
    ComponentRegistry as IComponentRegistry,
    ComponentRegistryEntry,
    DecoratorRegistryEntry,
} from './types'

class ComponentRegistryImpl implements IComponentRegistry {
    private components: Map<string, React.ComponentType<any>> = new Map()
    private componentMetadata: Map<string, ComponentRegistryEntry> = new Map()
    private decorators: Map<string, React.ComponentType<any>> = new Map()
    private decoratorMetadata: Map<string, DecoratorRegistryEntry> = new Map()

    registerComponent(entry: ComponentRegistryEntry): void {
        this.components.set(entry.name, entry.component)
        this.componentMetadata.set(entry.name, entry)
    }

    getComponent(name: string): React.ComponentType<any> | undefined {
        return this.components.get(name)
    }

    registerDecorator(entry: DecoratorRegistryEntry): void {
        this.decorators.set(entry.name, entry.component)
        this.decoratorMetadata.set(entry.name, entry)
    }

    getDecorator(name: string): React.ComponentType<any> | undefined {
        return this.decorators.get(name)
    }

    listComponents(): string[] {
        return Array.from(this.components.keys())
    }

    /**
     * Get component metadata
     */
    getComponentMetadata(name: string): ComponentRegistryEntry | undefined {
        return this.componentMetadata.get(name)
    }

    /**
     * Get decorator metadata
     */
    getDecoratorMetadata(name: string): DecoratorRegistryEntry | undefined {
        return this.decoratorMetadata.get(name)
    }
}

// Global registry instance
export const componentRegistry = new ComponentRegistryImpl()

// React context for registry
export const ComponentRegistryContext = React.createContext<IComponentRegistry>(componentRegistry)

/**
 * Hook to access component registry
 */
export function useComponentRegistry(): IComponentRegistry {
    return React.useContext(ComponentRegistryContext)
}

