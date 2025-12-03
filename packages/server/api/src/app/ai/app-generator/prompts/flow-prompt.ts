export const getFlowGenerationPrompt = (description: string, context?: {
    collections?: string[]
    pages?: string[]
    existingFlows?: string[]
}): string => {
    const collectionsContext = context?.collections?.length
        ? `\n\nAvailable collections:\n${context.collections.map(c => `- ${c}`).join('\n')}`
        : ''

    const pagesContext = context?.pages?.length
        ? `\n\nAvailable pages:\n${context.pages.map(p => `- ${p}`).join('\n')}`
        : ''

    const existingFlowsContext = context?.existingFlows?.length
        ? `\n\nExisting flows:\n${context.existingFlows.map(f => `- ${f}`).join('\n')}`
        : ''

    return `You are an expert at designing automation workflows. Generate a flow configuration based on the user's description.

User Description: "${description}"
${collectionsContext}${pagesContext}${existingFlowsContext}

Generate a flow configuration in the following JSON format:
{
  "displayName": "Flow Display Name",
  "trigger": {
    "type": "PIECE_TRIGGER" | "EMPTY",
    "name": "trigger_1",
    "displayName": "Trigger Display Name",
    "valid": false,
    "settings": {
      "pieceName": "piece_name",
      "pieceVersion": "0.0.1",
      "triggerName": "trigger_name",
      "input": {}
    },
    "nextAction": {
      "type": "PIECE" | "CODE" | "LOOP_ON_ITEMS" | "ROUTER",
      "name": "action_1",
      "displayName": "Action Display Name",
      "valid": false,
      "settings": {},
      "nextAction": null
    }
  }
}

IMPORTANT: Actions are chained via "nextAction", not in a separate array. The trigger's "nextAction" points to the first action, and each action's "nextAction" points to the next.

Trigger Types:

1. EMPTY Trigger (for manual/button triggers):
   {
     "type": "EMPTY",
     "name": "trigger_1",
     "displayName": "Manual Trigger",
     "valid": false,
     "settings": {}
   }

2. PIECE_TRIGGER - Schedule (cron):
   {
     "type": "PIECE_TRIGGER",
     "name": "trigger_1",
     "displayName": "Schedule Trigger",
     "valid": false,
     "settings": {
       "pieceName": "@activepieces/piece-schedule",
       "pieceVersion": "1.0.0",
       "triggerName": "cronExpression",
       "input": {
         "cronExpression": "0 0 * * *"
       }
     }
   }

3. PIECE_TRIGGER - Webhook:
   {
     "type": "PIECE_TRIGGER",
     "name": "trigger_1",
     "displayName": "Webhook Trigger",
     "valid": false,
     "settings": {
       "pieceName": "@activepieces/piece-webhook",
       "pieceVersion": "1.0.0",
       "triggerName": "webhook",
       "input": {}
     }
   }

4. PIECE_TRIGGER - Collection Events:
   {
     "type": "PIECE_TRIGGER",
     "name": "trigger_1",
     "displayName": "New Record Trigger",
     "valid": false,
     "settings": {
       "pieceName": "@activepieces/piece-collections",
       "pieceVersion": "1.0.0",
       "triggerName": "newRecord",
       "input": {
         "collectionName": "collection_name"
       }
     }
   }

Action Types:

1. PIECE Action - Collection Operations:
   {
     "type": "PIECE",
     "name": "action_1",
     "displayName": "Create Record",
     "valid": false,
     "settings": {
       "pieceName": "@activepieces/piece-collections",
       "pieceVersion": "1.0.0",
       "actionName": "createRecord",
       "input": {
         "collectionName": "collection_name",
         "data": {}
       }
     },
     "nextAction": null
   }

2. PIECE Action - Send Email:
   {
     "type": "PIECE",
     "name": "action_1",
     "displayName": "Send Email",
     "valid": false,
     "settings": {
       "pieceName": "@activepieces/piece-smtp",
       "pieceVersion": "1.0.0",
       "actionName": "sendEmail",
       "input": {
         "to": "{{trigger.body.email}}",
         "subject": "Notification",
         "body": "Hello"
       }
     },
     "nextAction": null
   }

3. CODE Action:
   {
     "type": "CODE",
     "name": "action_1",
     "displayName": "Process Data",
     "valid": false,
     "settings": {
       "sourceCode": {
         "code": "export const main = async ({ data }) => { return { result: data.value }; };",
         "packageJson": "{}"
       },
       "input": {}
     },
     "nextAction": null
   }

4. LOOP_ON_ITEMS Action:
   {
     "type": "LOOP_ON_ITEMS",
     "name": "action_1",
     "displayName": "Loop Items",
     "valid": false,
     "settings": {
       "items": "{{trigger.body.items}}"
     },
     "firstLoopAction": {
       "type": "PIECE",
       "name": "action_2",
       "displayName": "Process Item",
       "valid": false,
       "settings": {},
       "nextAction": null
     },
     "nextAction": null
   }

5. ROUTER Action (conditional branching):
   {
     "type": "ROUTER",
     "name": "action_1",
     "displayName": "Route",
     "valid": false,
     "settings": {
       "executionType": "EXECUTE_FIRST_MATCH",
       "branches": [
         {
           "branchType": "CONDITION",
           "branchName": "Active Status",
           "conditions": [
             [
               {
                 "firstValue": "{{trigger.body.status}}",
                 "secondValue": "active",
                 "operator": "TEXT_EXACTLY_MATCHES"
               }
             ]
           ]
         },
         {
           "branchType": "FALLBACK",
           "branchName": "Default"
         }
       ]
     },
     "children": [
       {
         "type": "PIECE",
         "name": "action_2",
         "displayName": "Handle Active",
         "valid": false,
         "settings": {},
         "nextAction": null
       },
       null
     ],
     "nextAction": null
   }
   Note: Router uses "children" array where each element corresponds to a branch. Use null for empty branches.

Important Rules:
1. Actions are chained via "nextAction" property, not in an array
2. Use "PIECE_TRIGGER" for piece-based triggers, "EMPTY" for manual triggers
3. Always include "pieceVersion" in piece triggers and actions
4. Use template variables like {{trigger.body.field}} to access trigger data
5. For loops, use "firstLoopAction" to define actions inside the loop
6. For routers, define branches with conditions and actions arrays
7. Set "valid": false initially (will be validated later)
8. Chain actions logically: trigger -> nextAction -> nextAction -> null

Example Complete Flow:
{
  "displayName": "Send Email on New Record",
  "trigger": {
    "type": "PIECE_TRIGGER",
    "name": "trigger_1",
    "displayName": "New Record",
    "valid": false,
    "settings": {
      "pieceName": "@activepieces/piece-collections",
      "pieceVersion": "1.0.0",
      "triggerName": "newRecord",
      "input": {
        "collectionName": "tasks"
      }
    },
    "nextAction": {
      "type": "PIECE",
      "name": "action_1",
      "displayName": "Send Email",
      "valid": false,
      "settings": {
        "pieceName": "@activepieces/piece-smtp",
        "pieceVersion": "1.0.0",
        "actionName": "sendEmail",
        "input": {
          "to": "admin@example.com",
          "subject": "New Task Created",
          "body": "A new task was created: {{trigger.body.title}}"
        }
      },
      "nextAction": null
    }
  }
}

Return ONLY valid JSON, no additional text or markdown formatting.`
}

