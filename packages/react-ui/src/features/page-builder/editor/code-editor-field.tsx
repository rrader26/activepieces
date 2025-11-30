/**
 * Code Editor Field
 * 
 * A code editor component with syntax highlighting and validation for HTML and JavaScript.
 */

import React, { useState, useEffect } from 'react'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { githubDark, githubLight } from '@uiw/codemirror-theme-github'
import CodeMirror, { EditorState, EditorView } from '@uiw/react-codemirror'
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint'
import { useTheme } from '@/components/theme-provider'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

export interface CodeEditorFieldProps {
    id: string
    label: string
    value: string
    onChange: (value: string) => void
    language: 'html' | 'javascript'
    placeholder?: string
    description?: string
    minHeight?: string
    className?: string
    onValidationChange?: (errors: string[]) => void
}

const styleTheme = EditorView.baseTheme({
    '&.cm-editor.cm-focused': {
        outline: 'none',
    },
    '&.cm-editor': {
        fontSize: '14px',
    },
    '&.cm-scroller': {
        fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
    },
})

export function CodeEditorField({
    id,
    label,
    value,
    onChange,
    language,
    placeholder,
    description,
    minHeight = '500px',
    className,
    onValidationChange,
}: CodeEditorFieldProps): React.ReactElement {
    const { theme } = useTheme()
    const codeEditorTheme = theme === 'dark' ? githubDark : githubLight

    // Custom JavaScript linter
    const createJavaScriptLinter = () => {
        return linter((view) => {
            const diagnostics: Diagnostic[] = []
            const code = view.state.doc.toString()
            
            if (!code.trim()) {
                return diagnostics
            }
            
            try {
                // Try to parse as JavaScript to catch syntax errors
                new Function(code)
            } catch (error) {
                if (error instanceof SyntaxError) {
                    // Try to extract line number from error message
                    const lineMatch = error.message.match(/line (\d+)/i)
                    const line = lineMatch ? parseInt(lineMatch[1]) - 1 : 0
                    
                    diagnostics.push({
                        from: view.state.doc.line(line + 1).from,
                        to: view.state.doc.line(line + 1).to,
                        severity: 'error',
                        message: error.message,
                    })
                }
            }
            
            return diagnostics
        })
    }

    const extensions = [
        styleTheme,
        EditorView.editable.of(true),
        language === 'html' ? html() : javascript({ jsx: false, typescript: false }),
        EditorView.lineWrapping,
        EditorState.tabSize.of(2),
        // Add linting for JavaScript
        ...(language === 'javascript' ? [
            lintGutter(),
            createJavaScriptLinter(),
        ] : []),
    ]

    const [validationErrors, setValidationErrors] = useState<string[]>([])

    // Basic validation
    useEffect(() => {
        const errors: string[] = []
        
        if (language === 'javascript' && value) {
            // Basic syntax check - try to parse as JavaScript
            try {
                // Use Function constructor to check syntax (safer than eval)
                if (value.trim()) {
                    new Function(value)
                }
            } catch (error) {
                if (error instanceof SyntaxError) {
                    errors.push(`Syntax error: ${error.message}`)
                }
            }
        }
        
        if (language === 'html' && value) {
            // Basic HTML validation - check for unclosed tags (simplified)
            const openTags = value.match(/<[^/][^>]*>/g) || []
            const closeTags = value.match(/<\/[^>]+>/g) || []
            // This is a simplified check - a full HTML validator would be more complex
            if (openTags.length > closeTags.length + 5) {
                // Allow some imbalance for self-closing tags, but flag if too many
                errors.push('Possible unclosed HTML tags detected')
            }
        }
        
        setValidationErrors(errors)
        if (onValidationChange) {
            onValidationChange(errors)
        }
    }, [value, language, onValidationChange])

    return (
        <div className={cn('space-y-2', className)}>
            <Label htmlFor={id}>{label}</Label>
            <div className="border rounded-lg overflow-hidden">
                <CodeMirror
                    id={id}
                    value={value || ''}
                    className="border-none"
                    minHeight={minHeight}
                    width="100%"
                    height="100%"
                    maxWidth="100%"
                    placeholder={placeholder}
                    basicSetup={{
                        foldGutter: true,
                        lineNumbers: true,
                        searchKeymap: true,
                        lintKeymap: true,
                        autocompletion: true,
                        foldKeymap: true,
                        highlightActiveLine: true,
                        highlightActiveLineGutter: true,
                        bracketMatching: true,
                        closeBrackets: true,
                        indentOnInput: true,
                        syntaxHighlighting: true,
                    }}
                    lang={language}
                    onChange={(value) => onChange(value)}
                    theme={codeEditorTheme}
                    extensions={extensions}
                />
            </div>
            {validationErrors.length > 0 && (
                <Alert variant="destructive" className="mt-2">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                        <ul className="list-disc list-inside space-y-1">
                            {validationErrors.map((error, index) => (
                                <li key={index} className="text-xs">{error}</li>
                            ))}
                        </ul>
                    </AlertDescription>
                </Alert>
            )}
            {description && (
                <p className="text-xs text-muted-foreground">{description}</p>
            )}
        </div>
    )
}

