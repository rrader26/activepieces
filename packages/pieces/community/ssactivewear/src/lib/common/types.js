"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSActiveWearAuth = void 0;
const typebox_1 = require("@sinclair/typebox");
exports.SSActiveWearAuth = typebox_1.Type.Object({
    apiKey: typebox_1.Type.String({
        displayName: 'API Key',
        description: 'Your SSActiveWear API key',
        required: true,
    }),
    accountNumber: typebox_1.Type.String({
        displayName: 'Account Number',
        description: 'Your SSActiveWear account number',
        required: true,
    }),
});
//# sourceMappingURL=types.js.map