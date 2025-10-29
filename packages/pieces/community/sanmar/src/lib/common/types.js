"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SanMarAuth = void 0;
const typebox_1 = require("@sinclair/typebox");
exports.SanMarAuth = typebox_1.Type.Object({
    customerNumber: typebox_1.Type.Number({
        displayName: 'SanMar Customer Number',
        description: 'Your SanMar customer number',
        required: true,
    }),
    username: typebox_1.Type.String({
        displayName: 'SanMar Username',
        description: 'Your SanMar.com username',
        required: true,
    }),
    password: typebox_1.Type.String({
        displayName: 'SanMar Password',
        description: 'Your SanMar.com password',
        required: true,
    }),
});
//# sourceMappingURL=types.js.map