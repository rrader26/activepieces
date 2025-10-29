"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCustomerAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.createCustomerAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_customer',
    displayName: 'Create Customer',
    description: 'Create a new customer.',
    props: {
        email: pieces_framework_1.Property.ShortText({
            displayName: 'Email',
            required: false,
        }),
        verifiedEmail: pieces_framework_1.Property.Checkbox({
            displayName: 'Verified Email',
            description: 'Whether the customer has verified their email.',
            required: false,
            defaultValue: true,
        }),
        sendEmailInvite: pieces_framework_1.Property.Checkbox({
            displayName: 'Send Email Invite',
            required: false,
            defaultValue: false,
        }),
        firstName: pieces_framework_1.Property.ShortText({
            displayName: 'First Name',
            required: false,
        }),
        lastName: pieces_framework_1.Property.ShortText({
            displayName: 'Last Name',
            required: false,
        }),
        phoneNumber: pieces_framework_1.Property.ShortText({
            displayName: 'Phone Number',
            required: false,
        }),
        tags: pieces_framework_1.Property.ShortText({
            displayName: 'Tags',
            description: 'A string of comma-separated tags for filtering and search',
            required: false,
        }),
        acceptsMarketing: pieces_framework_1.Property.Checkbox({
            displayName: 'Accepts Marketing ?',
            required: false
        })
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { email, verifiedEmail, sendEmailInvite, firstName, lastName, phoneNumber, tags, acceptsMarketing } = propsValue;
            return yield (0, common_1.createCustomer)({
                email,
                verified_email: verifiedEmail,
                send_email_invite: sendEmailInvite,
                first_name: firstName,
                last_name: lastName,
                phone: phoneNumber,
                tags,
                email_marketing_consent: {
                    state: acceptsMarketing ? 'subscribed' : 'not_subscribed',
                    opt_in_level: "unknown"
                }
            }, auth);
        });
    },
});
//# sourceMappingURL=create-customer.js.map