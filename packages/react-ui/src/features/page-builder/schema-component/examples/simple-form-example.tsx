/**
 * Simple Form Example
 * 
 * Demonstrates how to use the Schema Component System to build a form.
 */

import React, { useState } from 'react'
import { SchemaRenderer, ComponentRegistryContext, componentRegistry } from '../index'

const formSchema = {
    'x-decorator': 'FormLayout',
    'x-decorator-props': {
        columns: 2,
        gap: 4,
    },
    properties: {
        firstName: {
            'x-component': 'Input',
            'x-decorator': 'FormItem',
            title: 'First Name',
            name: 'firstName',
            required: true,
            'x-component-props': {
                placeholder: 'Enter first name',
            },
        },
        lastName: {
            'x-component': 'Input',
            'x-decorator': 'FormItem',
            title: 'Last Name',
            name: 'lastName',
            required: true,
            'x-component-props': {
                placeholder: 'Enter last name',
            },
        },
        email: {
            'x-component': 'Input',
            'x-decorator': 'FormItem',
            title: 'Email',
            name: 'email',
            required: true,
            'x-component-props': {
                type: 'email',
                placeholder: 'Enter email address',
            },
        },
        country: {
            'x-component': 'Select',
            'x-decorator': 'FormItem',
            title: 'Country',
            name: 'country',
            'x-component-props': {
                options: [
                    { label: 'United States', value: 'us' },
                    { label: 'Canada', value: 'ca' },
                    { label: 'United Kingdom', value: 'uk' },
                ],
                placeholder: 'Select a country',
            },
        },
        message: {
            'x-component': 'Textarea',
            'x-decorator': 'FormItem',
            title: 'Message',
            name: 'message',
            'x-component-props': {
                rows: 4,
                placeholder: 'Enter your message',
            },
        },
    },
}

export function SimpleFormExample(): React.ReactElement {
    const [formData, setFormData] = useState<Record<string, any>>({})

    const handleFieldChange = (name: string, value: any) => {
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleSubmit = () => {
        console.log('Form data:', formData)
        // Submit form data
    }

    return (
        <ComponentRegistryContext.Provider value={componentRegistry}>
            <div className="max-w-2xl mx-auto p-6 space-y-6">
                <h2 className="text-2xl font-bold">Schema Form Example</h2>
                
                <SchemaRenderer
                    schema={formSchema}
                    value={formData}
                    onChange={(newData) => {
                        // Handle nested updates
                        setFormData(newData)
                    }}
                />
                
                <div className="flex gap-4">
                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded"
                    >
                        Submit
                    </button>
                    <button
                        onClick={() => setFormData({})}
                        className="px-4 py-2 bg-secondary text-secondary-foreground rounded"
                    >
                        Reset
                    </button>
                </div>
                
                <div className="mt-4 p-4 bg-muted rounded">
                    <h3 className="font-semibold mb-2">Form Data:</h3>
                    <pre className="text-sm">{JSON.stringify(formData, null, 2)}</pre>
                </div>
            </div>
        </ComponentRegistryContext.Provider>
    )
}

