/**
 * Page User OTP Entity
 * 
 * Stores one-time passwords for page users (email verification, password reset, etc.)
 */

import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart, ApIdSchema } from '../../database/database-common'

export enum PageUserOtpType {
    EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
    PASSWORD_RESET = 'PASSWORD_RESET',
}

export enum PageUserOtpState {
    PENDING = 'PENDING',
    CONFIRMED = 'CONFIRMED',
    EXPIRED = 'EXPIRED',
}

export interface PageUserOtp {
    id: string
    created: Date
    updated: Date
    type: PageUserOtpType
    userId: string // Page user ID
    value: string // OTP code
    state: PageUserOtpState
}

export const PageUserOtpEntity = new EntitySchema<PageUserOtp>({
    name: 'page_user_otp',
    columns: {
        ...BaseColumnSchemaPart,
        type: {
            type: String,
            nullable: false,
        },
        userId: {
            ...ApIdSchema,
            nullable: false,
        },
        value: {
            type: String,
            nullable: false,
        },
        state: {
            type: String,
            nullable: false,
            default: PageUserOtpState.PENDING,
        },
    },
    indices: [
        {
            name: 'idx_page_user_otp_user_id_type',
            columns: ['userId', 'type'],
            unique: true,
        },
    ],
})

