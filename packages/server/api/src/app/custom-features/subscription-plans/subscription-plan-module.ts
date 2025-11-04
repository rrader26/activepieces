import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { subscriptionPlanController } from './subscription-plan-controller'
import { subscriptionBillingController } from './subscription-billing-controller'
import { subscriptionWebhookController } from './subscription-webhook-controller'
import { subscriptionBillingInfoController } from './subscription-billing-info-controller'
import { subscriptionSyncService } from './subscription-sync-service'
import { systemJobHandlers } from '../../helper/system-jobs/job-handlers'
import { systemJobsSchedule } from '../../helper/system-jobs/system-job'
import { SystemJobName } from '../../helper/system-jobs/common'

export const subscriptionPlanModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(subscriptionPlanController, { prefix: '/v1' })
    await app.register(subscriptionBillingController, { prefix: '/v1' })
    await app.register(subscriptionWebhookController, { prefix: '/v1' })
    await app.register(subscriptionBillingInfoController, { prefix: '/v1' })

    // Register subscription sync job handler
    systemJobHandlers.registerJobHandler(SystemJobName.SUBSCRIPTION_SYNC, async (data) => {
        const syncService = subscriptionSyncService(app.log)
        
        if (data.subscriptionPlanId) {
            // Sync all platforms for a specific plan
            await syncService.syncPlatformsForPlan(data.subscriptionPlanId)
        } else if (data.platformId) {
            // Sync a specific platform
            await syncService.syncPlatform(data.platformId)
        } else {
            // Sync all platforms (periodic job)
            await syncService.syncAllPlatforms()
        }
    })

    // Set up periodic subscription sync job (runs daily at 2 AM UTC)
    await systemJobsSchedule(app.log).upsertJob({
        job: {
            name: SystemJobName.SUBSCRIPTION_SYNC,
            data: {},
        },
        schedule: {
            type: 'repeated',
            cron: '0 2 * * *', // Daily at 2 AM UTC
        },
    })
}

