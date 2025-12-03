/**
 * Register Default Blocks
 * 
 * Registers all default block types with the block manager.
 */

import { blockManager } from '../block-manager'
import { BlockDefinition } from '../types'

export function registerDefaultBlocks(): void {
    // Table Block
    blockManager.registerBlock({
        type: 'TableBlock',
        title: 'Table',
        description: 'Display data in a table format',
        category: 'data',
        defaultSchema: {
            'x-component': 'Card',
            title: 'Table',
            'x-component-props': {
                collectionName: '',
            },
        },
        canHaveChildren: false,
    })

    // Form Block
    blockManager.registerBlock({
        type: 'FormBlock',
        title: 'Form',
        description: 'Create a form with input fields',
        category: 'form',
        defaultSchema: {
            'x-component': 'Card',
            title: 'Form',
            properties: {
                fields: {
                    'x-decorator': 'FormLayout',
                    'x-decorator-props': {
                        columns: 1,
                    },
                },
            },
        },
        canHaveChildren: true,
    })

    // Form View Block
    blockManager.registerBlock({
        type: 'FormViewBlock',
        title: 'Form View',
        description: 'Display a public form view that submits data to a collection',
        category: 'form',
        defaultSchema: {
            'x-component': 'Card',
            title: 'Form View',
            'x-component-props': {
                formToken: '',
            },
        },
        canHaveChildren: false,
    })

    // Details Block
    blockManager.registerBlock({
        type: 'DetailsBlock',
        title: 'Details',
        description: 'Display a single record\'s details',
        category: 'data',
        defaultSchema: {
            'x-component': 'Card',
            title: 'Details',
            'x-component-props': {
                collectionName: '',
            },
        },
        canHaveChildren: false,
    })

    // List Block
    blockManager.registerBlock({
        type: 'ListBlock',
        title: 'List',
        description: 'Display data in a list format',
        category: 'data',
        defaultSchema: {
            'x-component': 'Card',
            title: 'List',
            'x-component-props': {
                collectionName: '',
            },
        },
        canHaveChildren: false,
    })

    // Grid Card Block
    blockManager.registerBlock({
        type: 'GridCardBlock',
        title: 'Grid Card',
        description: 'Display data in a grid of cards',
        category: 'data',
        defaultSchema: {
            'x-component': 'Card',
            title: 'Grid Card',
            'x-component-props': {
                collectionName: '',
            },
        },
        canHaveChildren: false,
    })

    // Layout Block
    blockManager.registerBlock({
        type: 'LayoutBlock',
        title: 'Layout',
        description: 'Container for organizing blocks',
        category: 'layout',
        defaultSchema: {
            'x-decorator': 'FormLayout',
            'x-decorator-props': {
                columns: 2,
                gap: 4,
            },
        },
        canHaveChildren: true,
    })

    // Card Block
    blockManager.registerBlock({
        type: 'CardBlock',
        title: 'Card',
        description: 'Card container with header and content',
        category: 'layout',
        defaultSchema: {
            'x-component': 'Card',
            title: 'Card Title',
            description: 'Card description',
        },
        canHaveChildren: true,
    })

    // Markdown Block / Custom Code Block
    blockManager.registerBlock({
        type: 'MarkdownBlock',
        title: 'Markdown / Custom Code',
        description: 'Display markdown content or execute custom HTML/JavaScript code securely',
        category: 'custom',
        defaultSchema: {
            'x-component': 'MarkdownBlock',
            'x-component-props': {
                mode: 'markdown', // 'markdown' or 'code'
                content: '',
                html: '',
                javascript: '',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Text Block (Wix-style)
    blockManager.registerBlock({
        type: 'TextBlock',
        title: 'Text',
        description: 'Add text content with rich editing',
        category: 'data',
        defaultSchema: {
            'x-component': 'TextBlock',
            'x-component-props': {
                content: 'Type your text here...',
                tag: 'p',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Heading Block
    blockManager.registerBlock({
        type: 'HeadingBlock',
        title: 'Heading',
        description: 'Add heading text (H1-H6)',
        category: 'data',
        defaultSchema: {
            'x-component': 'TextBlock',
            'x-component-props': {
                content: 'Heading',
                tag: 'h1',
                styles: { fontSize: '2rem', fontWeight: 'bold' },
            },
        },
        canHaveChildren: false,
    })

    // Image Block (Wix-style)
    blockManager.registerBlock({
        type: 'ImageBlock',
        title: 'Image',
        description: 'Add an image to your page',
        category: 'data',
        defaultSchema: {
            'x-component': 'ImageBlock',
            'x-component-props': {
                src: '',
                alt: 'Image',
                width: '100%',
                height: 'auto',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Button Block (Wix-style)
    blockManager.registerBlock({
        type: 'ButtonBlock',
        title: 'Button',
        description: 'Add a clickable button',
        category: 'data',
        defaultSchema: {
            'x-component': 'ButtonBlock',
            'x-component-props': {
                text: 'Button',
                href: '#',
                target: '_self',
                variant: 'default',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Map Block
    blockManager.registerBlock({
        type: 'MapBlock',
        title: 'Map',
        description: 'Display an interactive map with location',
        category: 'data',
        defaultSchema: {
            'x-component': 'MapBlock',
            'x-component-props': {
                latitude: undefined,
                longitude: undefined,
                address: '',
                zoom: 13,
                height: '400px',
                collectionName: '',
                latitudeField: '',
                longitudeField: '',
                addressField: '',
            },
        },
        canHaveChildren: false,
    })

    // Iframe Block
    blockManager.registerBlock({
        type: 'IframeBlock',
        title: 'Iframe',
        description: 'Embed external content via iframe',
        category: 'custom',
        defaultSchema: {
            'x-component': 'IframeBlock',
            'x-component-props': {
                src: '',
                width: '100%',
                height: '600px',
                allowFullScreen: true,
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Collapse Block
    blockManager.registerBlock({
        type: 'CollapseBlock',
        title: 'Collapse',
        description: 'Collapsible filter/accordion component',
        category: 'custom',
        defaultSchema: {
            'x-component': 'CollapseBlock',
            'x-component-props': {
                title: 'Collapse Title',
                defaultOpen: false,
                styles: {},
            },
        },
        canHaveChildren: true,
    })

    // Action Panel Block
    blockManager.registerBlock({
        type: 'ActionPanelBlock',
        title: 'Action panel',
        description: 'Action buttons/controls panel',
        category: 'custom',
        defaultSchema: {
            'x-component': 'ActionPanelBlock',
            'x-component-props': {
                actions: [],
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Calendar Block
    blockManager.registerBlock({
        type: 'CalendarBlock',
        title: 'Calendar',
        description: 'Display collection data in calendar view',
        category: 'data',
        defaultSchema: {
            'x-component': 'CalendarBlock',
            'x-component-props': {
                collectionName: '',
                dateField: 'date',
                titleField: 'title',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Charts Block
    blockManager.registerBlock({
        type: 'ChartsBlock',
        title: 'Charts',
        description: 'Display data visualizations (line, bar, pie charts)',
        category: 'data',
        defaultSchema: {
            'x-component': 'ChartsBlock',
            'x-component-props': {
                collectionName: '',
                chartType: 'bar',
                xField: '',
                yField: '',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Gantt Block
    blockManager.registerBlock({
        type: 'GanttBlock',
        title: 'Gantt',
        description: 'Display project timeline/Gantt chart',
        category: 'data',
        defaultSchema: {
            'x-component': 'GanttBlock',
            'x-component-props': {
                collectionName: '',
                startDateField: 'startDate',
                endDateField: 'endDate',
                titleField: 'title',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Kanban Block
    blockManager.registerBlock({
        type: 'KanbanBlock',
        title: 'Kanban',
        description: 'Display collection data in Kanban board',
        category: 'data',
        defaultSchema: {
            'x-component': 'KanbanBlock',
            'x-component-props': {
                collectionName: '',
                statusField: 'status',
                titleField: 'title',
                columns: ['To Do', 'In Progress', 'Done'],
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Navigation Block
    blockManager.registerBlock({
        type: 'NavigationBlock',
        title: 'Navigation',
        description: 'Display navigation menu from master page',
        category: 'layout',
        defaultSchema: {
            'x-component': 'NavigationBlock',
            'x-component-props': {
                masterPageId: '',
                orientation: 'horizontal',
                styles: {},
            },
        },
        canHaveChildren: false,
    })

    // Protected Block - Container that protects child blocks with authentication
    blockManager.registerBlock({
        type: 'ProtectedBlock',
        title: 'Protected Content',
        description: 'Protect blocks with authentication. Shows login/register automatically if not authenticated.',
        category: 'layout',
        defaultSchema: {
            'x-component': 'ProtectedBlock',
            'x-component-props': {
                mode: 'both', // 'login', 'register', or 'both'
                showRegisterLink: true,
                showLoginLink: true,
            },
        },
        canHaveChildren: true,
    })

    // Page Login Block (kept for backward compatibility and standalone use)
    blockManager.registerBlock({
        type: 'PageLoginBlock',
        title: 'Login Form',
        description: 'Display login form for page users',
        category: 'form',
        defaultSchema: {
            'x-component': 'PageLoginBlock',
            'x-component-props': {
                mode: 'login', // 'login', 'register', or 'both'
                showRegisterLink: true,
                showLoginLink: true,
            },
        },
        canHaveChildren: false,
    })

    // Page Register Block (kept for backward compatibility and standalone use)
    blockManager.registerBlock({
        type: 'PageRegisterBlock',
        title: 'Register Form',
        description: 'Display registration form for page users',
        category: 'form',
        defaultSchema: {
            'x-component': 'PageRegisterBlock',
            'x-component-props': {
                showLoginLink: true,
            },
        },
        canHaveChildren: false,
    })
}

