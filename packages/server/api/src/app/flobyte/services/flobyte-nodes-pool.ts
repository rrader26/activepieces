import { IComponentNodes, IComponentCredentials } from './flobyte-interfaces'
import path from 'path'
import { Dirent } from 'fs'
import { promises } from 'fs'
import { FastifyBaseLogger } from 'fastify'

export class FlobyteNodesPool {
    componentNodes: IComponentNodes = {}
    componentCredentials: IComponentCredentials = {}
    private credentialIconPath: Record<string, string> = {}
    private logger: FastifyBaseLogger

    constructor(logger: FastifyBaseLogger) {
        this.logger = logger
    }

    /**
     * Initialize to get all nodes & credentials
     */
    async initialize() {
        try {
            await this.initializeNodes()
            await this.initializeCredentials()
            this.logger.info(`[Flobyte] Initialized ${Object.keys(this.componentNodes).length} nodes and ${Object.keys(this.componentCredentials).length} credentials`)
        } catch (error) {
            this.logger.error(`[Flobyte] Error initializing nodes pool: ${error}`)
            throw error
        }
    }

    /**
     * Initialize nodes from flowise-components package
     */
    private async initializeNodes() {
        try {
            // Try to find flowise-components in node_modules
            const nodeModulesPath = path.join(process.cwd(), 'node_modules', 'flowise-components')
            const distPath = path.join(nodeModulesPath, 'dist', 'nodes')
            
            // Check if flowise-components exists
            try {
                await promises.access(distPath)
            } catch {
                this.logger.warn('[Flobyte] flowise-components not found. Flobyte nodes will not be available.')
                return
            }

            const disabled_nodes = process.env.DISABLED_NODES ? process.env.DISABLED_NODES.split(',') : []
            const nodeFiles = await this.getFiles(distPath)
            
            await Promise.all(
                nodeFiles.map(async (file) => {
                    if (file.endsWith('.js')) {
                        try {
                            const nodeModule = await require(file)

                            if (nodeModule.nodeClass) {
                                const newNodeInstance = new nodeModule.nodeClass()
                                newNodeInstance.filePath = file

                                // Replace file icon with absolute path
                                if (
                                    newNodeInstance.icon &&
                                    (newNodeInstance.icon.endsWith('.svg') ||
                                        newNodeInstance.icon.endsWith('.png') ||
                                        newNodeInstance.icon.endsWith('.jpg'))
                                ) {
                                    const filePath = file.replace(/\\/g, '/').split('/')
                                    filePath.pop()
                                    const nodeIconAbsolutePath = `${filePath.join('/')}/${newNodeInstance.icon}`
                                    newNodeInstance.icon = nodeIconAbsolutePath

                                    // Store icon path for componentCredentials
                                    if (newNodeInstance.credential) {
                                        for (const credName of newNodeInstance.credential.credentialNames) {
                                            this.credentialIconPath[credName] = nodeIconAbsolutePath
                                        }
                                    }
                                }

                                const skipCategories = ['Analytic', 'SpeechToText']
                                const conditionOne = !skipCategories.includes(newNodeInstance.category)

                                // For now, allow all nodes (can add feature flag later)
                                const isCommunityNodesAllowed = true
                                const isAuthorPresent = newNodeInstance.author
                                let conditionTwo = true
                                if (!isCommunityNodesAllowed && isAuthorPresent) conditionTwo = false

                                const isDisabled = disabled_nodes.includes(newNodeInstance.name)

                                if (conditionOne && conditionTwo && !isDisabled) {
                                    this.componentNodes[newNodeInstance.name] = newNodeInstance
                                }
                            }
                        } catch (err: any) {
                            // Check if error is due to missing optional dependency
                            const errorMessage = err?.message || String(err)
                            const isMissingDependency = errorMessage.includes('Cannot find module') || 
                                                       errorMessage.includes('MODULE_NOT_FOUND')
                            
                            if (isMissingDependency) {
                                // Log as warning for missing optional dependencies (expected behavior)
                                const nodeName = file.split('/').pop()?.replace('.js', '') || 'unknown'
                                this.logger.warn(`[Flobyte] Skipping node ${nodeName} - missing optional dependency: ${errorMessage}`)
                            } else {
                                // Log as error for unexpected errors
                                this.logger.error(`[Flobyte] Error loading node from ${file}: ${err}`)
                            }
                        }
                    }
                })
            )
        } catch (error) {
            this.logger.error(`[Flobyte] Error initializing nodes: ${error}`)
        }
    }

    /**
     * Initialize credentials from flowise-components package
     */
    private async initializeCredentials() {
        try {
            const nodeModulesPath = path.join(process.cwd(), 'node_modules', 'flowise-components')
            const credentialsPath = path.join(nodeModulesPath, 'dist', 'credentials')
            
            try {
                await promises.access(credentialsPath)
            } catch {
                this.logger.warn('[Flobyte] flowise-components credentials not found.')
                return
            }

            const credentialFiles = await this.getFiles(credentialsPath)
            await Promise.all(
                credentialFiles.map(async (file) => {
                    if (file.endsWith('.credential.js')) {
                        try {
                            const credentialModule = await require(file)
                            if (credentialModule.credClass) {
                                const newCredInstance = new credentialModule.credClass()
                                newCredInstance.icon = this.credentialIconPath[newCredInstance.name] ?? ''
                                this.componentCredentials[newCredInstance.name] = newCredInstance
                            }
                        } catch (err) {
                            this.logger.error(`[Flobyte] Error loading credential from ${file}: ${err}`)
                        }
                    }
                })
            )
        } catch (error) {
            this.logger.error(`[Flobyte] Error initializing credentials: ${error}`)
        }
    }

    /**
     * Recursive function to get node files
     */
    private async getFiles(dir: string): Promise<string[]> {
        try {
            const dirents = await promises.readdir(dir, { withFileTypes: true })
            const files = await Promise.all(
                dirents.map((dirent: Dirent) => {
                    const res = path.resolve(dir, dirent.name)
                    return dirent.isDirectory() ? this.getFiles(res) : res
                })
            )
            return Array.prototype.concat(...files)
        } catch (error) {
            return []
        }
    }
}

