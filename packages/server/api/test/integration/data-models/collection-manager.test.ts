/**
 * Integration Tests for Collection Manager
 * 
 * Tests the persistent storage and collection management functionality.
 */

import { FastifyInstance } from 'fastify'
import { CollectionManager } from '../../../src/app/data-models/collection-manager'
import { CollectionOptions } from '../../../src/app/data-models/types'
import { createPluginTestApp } from '../../helpers/plugin-test-helper'

describe('Collection Manager - Persistent Storage', () => {
    let app: FastifyInstance
    let collectionManager: CollectionManager

    beforeAll(async () => {
        const context = await createPluginTestApp()
        app = context.app
        collectionManager = (app as any).collectionManager as CollectionManager
        
        if (!collectionManager) {
            throw new Error('CollectionManager not found on app instance')
        }
    })

    afterAll(async () => {
        await app.close()
    })

    beforeEach(async () => {
        // Clean up collections before each test
        const collections = collectionManager.getCollections()
        for (const collection of collections) {
            await collectionManager.removeCollection(collection.name)
        }
    })

    describe('Collection Definition', () => {
        it('should create a collection and persist to database', async () => {
            const options: CollectionOptions = {
                name: 'test-collection',
                label: 'Test Collection',
                fields: [
                    { name: 'title', type: 'string', required: true },
                    { name: 'description', type: 'text' },
                ],
            }

            const collection = await collectionManager.defineCollection(options)

            expect(collection).toBeDefined()
            expect(collection.name).toBe('test-collection')
            expect(collection.getFields()).toHaveLength(2)

            // Verify collection persists
            const found = collectionManager.getCollection('test-collection')
            expect(found).toBeDefined()
        })

        it('should load collections from database on initialization', async () => {
            // Create a collection
            await collectionManager.defineCollection({
                name: 'persistent-collection',
                fields: [{ name: 'name', type: 'string' }],
            })

            // Create a new manager instance (simulates restart)
            const newManager = new CollectionManager()
            await newManager.initialize()

            // Should load the collection from database
            const loaded = newManager.getCollection('persistent-collection')
            expect(loaded).toBeDefined()
            expect(loaded?.name).toBe('persistent-collection')
        })

        it('should throw error when creating duplicate collection', async () => {
            await collectionManager.defineCollection({
                name: 'duplicate-test',
                fields: [{ name: 'field1', type: 'string' }],
            })

            await expect(
                collectionManager.defineCollection({
                    name: 'duplicate-test',
                    fields: [{ name: 'field2', type: 'number' }],
                })
            ).rejects.toThrow('already exists')
        })
    })

    describe('Collection CRUD Operations', () => {
        it('should extend collection with new fields', async () => {
            await collectionManager.defineCollection({
                name: 'extendable',
                fields: [{ name: 'field1', type: 'string' }],
            })

            await collectionManager.extendCollection('extendable', {
                fields: [
                    { name: 'field1', type: 'string' },
                    { name: 'field2', type: 'number' },
                ],
            })

            const collection = collectionManager.getCollection('extendable')
            expect(collection?.getFields()).toHaveLength(2)
        })

        it('should remove collection from database', async () => {
            await collectionManager.defineCollection({
                name: 'to-delete',
                fields: [{ name: 'field1', type: 'string' }],
            })

            await collectionManager.removeCollection('to-delete')

            const collection = collectionManager.getCollection('to-delete')
            expect(collection).toBeUndefined()
        })

        it('should list all collections', async () => {
            await collectionManager.defineCollection({
                name: 'collection-1',
                fields: [{ name: 'field1', type: 'string' }],
            })

            await collectionManager.defineCollection({
                name: 'collection-2',
                fields: [{ name: 'field2', type: 'number' }],
            })

            const collections = collectionManager.getCollections()
            expect(collections.length).toBeGreaterThanOrEqual(2)
        })
    })

    describe('Repository Operations', () => {
        it('should create and retrieve records', async () => {
            await collectionManager.defineCollection({
                name: 'records-test',
                fields: [
                    { name: 'title', type: 'string', required: true },
                    { name: 'count', type: 'number' },
                ],
            })

            const repo = collectionManager.getRepository('records-test')
            expect(repo).toBeDefined()

            const record = await repo!.create({
                title: 'Test Record',
                count: 42,
            })

            expect(record.id).toBeDefined()
            expect(record.title).toBe('Test Record')
            expect(record.count).toBe(42)

            // Retrieve the record
            const found = await repo!.findOne({ where: { id: record.id } })
            expect(found).toBeDefined()
            expect(found?.title).toBe('Test Record')
        })

        it('should query records with filters', async () => {
            await collectionManager.defineCollection({
                name: 'filter-test',
                fields: [{ name: 'status', type: 'string' }],
            })

            const repo = collectionManager.getRepository('filter-test')!

            await repo.create({ status: 'active' })
            await repo.create({ status: 'inactive' })
            await repo.create({ status: 'active' })

            const activeRecords = await repo.find({ where: { status: 'active' } })
            expect(activeRecords.length).toBe(2)
        })

        it('should update records', async () => {
            await collectionManager.defineCollection({
                name: 'update-test',
                fields: [{ name: 'value', type: 'string' }],
            })

            const repo = collectionManager.getRepository('update-test')!

            const record = await repo.create({ value: 'original' })
            await repo.update({ id: record.id }, { value: 'updated' })

            const updated = await repo.findOne({ where: { id: record.id } })
            expect(updated?.value).toBe('updated')
        })

        it('should delete records', async () => {
            await collectionManager.defineCollection({
                name: 'delete-test',
                fields: [{ name: 'data', type: 'string' }],
            })

            const repo = collectionManager.getRepository('delete-test')!

            const record = await repo.create({ data: 'to-delete' })
            await repo.destroy({ id: record.id })

            const found = await repo.findOne({ where: { id: record.id } })
            expect(found).toBeNull()
        })

        it('should handle JSON fields', async () => {
            await collectionManager.defineCollection({
                name: 'json-test',
                fields: [
                    { name: 'metadata', type: 'json' },
                    { name: 'tags', type: 'array', elementType: 'string' },
                ],
            })

            const repo = collectionManager.getRepository('json-test')!

            const record = await repo.create({
                metadata: { key: 'value', nested: { data: 123 } },
                tags: ['tag1', 'tag2'],
            })

            expect(record.metadata).toEqual({ key: 'value', nested: { data: 123 } })
            expect(record.tags).toEqual(['tag1', 'tag2'])

            const found = await repo.findOne({ where: { id: record.id } })
            expect(found?.metadata).toEqual({ key: 'value', nested: { data: 123 } })
            expect(found?.tags).toEqual(['tag1', 'tag2'])
        })

        it('should validate required fields', async () => {
            await collectionManager.defineCollection({
                name: 'validation-test',
                fields: [
                    { name: 'requiredField', type: 'string', required: true },
                ],
            })

            const repo = collectionManager.getRepository('validation-test')!

            await expect(
                repo.create({}) // Missing required field
            ).rejects.toThrow('Validation failed')
        })

        it('should count records', async () => {
            await collectionManager.defineCollection({
                name: 'count-test',
                fields: [{ name: 'value', type: 'string' }],
            })

            const repo = collectionManager.getRepository('count-test')!

            await repo.create({ value: '1' })
            await repo.create({ value: '2' })
            await repo.create({ value: '3' })

            const count = await repo.count()
            expect(count).toBe(3)

            const filteredCount = await repo.count({ where: { value: '1' } })
            expect(filteredCount).toBe(1)
        })
    })

    describe('Field Management', () => {
        it('should validate field types', async () => {
            await collectionManager.defineCollection({
                name: 'field-types',
                fields: [
                    { name: 'stringField', type: 'string' },
                    { name: 'numberField', type: 'number' },
                    { name: 'booleanField', type: 'boolean' },
                ],
            })

            const repo = collectionManager.getRepository('field-types')!

            const record = await repo.create({
                stringField: 'text',
                numberField: 123,
                booleanField: true,
            })

            expect(record.stringField).toBe('text')
            expect(record.numberField).toBe(123)
            expect(record.booleanField).toBe(true)
        })
    })
})

