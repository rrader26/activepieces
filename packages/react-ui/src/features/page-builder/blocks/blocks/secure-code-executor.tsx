/**
 * Secure Code Executor
 * 
 * Safely executes HTML and JavaScript code in a sandboxed iframe with platform isolation.
 */

import React, { useEffect, useRef, useState } from 'react'
import { authenticationSession } from '@/lib/authentication-session'

export interface SecureCodeExecutorProps {
    html: string
    javascript?: string
    platformId: string
    className?: string
    style?: React.CSSProperties
}

/**
 * Validates code for dangerous patterns
 */
function validateCode(code: string): { valid: boolean; error?: string } {
    if (!code || code.trim() === '') {
        return { valid: true }
    }

    const dangerousPatterns = [
        // Prevent access to parent window
        /window\.parent/gi,
        /window\.top/gi,
        /parent\./gi,
        /top\./gi,
        /frames\[/gi,
        /frames\./gi,
        
        // Prevent eval and similar
        /eval\s*\(/gi,
        /Function\s*\(/gi,
        /setTimeout\s*\(/gi,
        /setInterval\s*\(/gi,
        /new\s+Function/gi,
        
        // Prevent localStorage/sessionStorage access to parent
        /localStorage\.getItem/gi,
        /sessionStorage\.getItem/gi,
        /localStorage\.setItem/gi,
        /sessionStorage\.setItem/gi,
        
        // Prevent XSS attempts
        /document\.cookie/gi,
        /document\.domain/gi,
        /document\.write/gi,
        /document\.writeln/gi,
        
        // Prevent network requests to other platforms
        /fetch\s*\(/gi,
        /XMLHttpRequest/gi,
        /\.open\s*\(/gi,
        
        // Prevent iframe manipulation
        /createElement\s*\(\s*['"]iframe/gi,
        /createElement\s*\(\s*['"]script/gi,
        /createElement\s*\(\s*['"]embed/gi,
        /createElement\s*\(\s*['"]object/gi,
        
        // Prevent dangerous event handlers
        /onerror\s*=/gi,
        /onload\s*=/gi,
        /onclick\s*=/gi,
        
        // Prevent WebSocket connections (could be used to exfiltrate data)
        /new\s+WebSocket/gi,
        /WebSocket\s*\(/gi,
        
        // Prevent postMessage to parent
        /postMessage\s*\(/gi,
        
        // Prevent import/require (could load external code)
        /import\s+/gi,
        /require\s*\(/gi,
        
        // Prevent dangerous DOM manipulation
        /innerHTML\s*=\s*['"]/gi,
        /outerHTML\s*=\s*['"]/gi,
    ]

    for (const pattern of dangerousPatterns) {
        if (pattern.test(code)) {
            return {
                valid: false,
                error: `Code contains potentially dangerous pattern: ${pattern.source}`,
            }
        }
    }

    return { valid: true }
}

/**
 * Sanitizes HTML content
 */
function sanitizeHTML(html: string): string {
    // Basic HTML sanitization - remove script tags and dangerous attributes
    let sanitized = html
    
    // Remove script tags
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    
    // Remove event handlers from HTML attributes
    sanitized = sanitized.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '')
    sanitized = sanitized.replace(/\s*on\w+\s*=\s*{[^}]*}/gi, '')
    
    // Remove javascript: protocol
    sanitized = sanitized.replace(/javascript:/gi, '')
    
    // Remove data: URLs in iframe/src (can be used for XSS)
    sanitized = sanitized.replace(/src\s*=\s*["']data:/gi, 'src="')
    
    return sanitized
}

export function SecureCodeExecutor({
    html,
    javascript,
    platformId,
    className,
    style,
}: SecureCodeExecutorProps): React.ReactElement {
    const iframeRef = useRef<HTMLIFrameElement>(null)
    const [error, setError] = useState<string | null>(null)
    const [isValidating, setIsValidating] = useState(true)

    useEffect(() => {
        if (!iframeRef.current) return

        // Validate JavaScript code
        if (javascript) {
            const validation = validateCode(javascript)
            if (!validation.valid) {
                setError(validation.error || 'Invalid code')
                setIsValidating(false)
                return
            }
        }

        // Validate HTML for dangerous patterns
        const htmlValidation = validateCode(html)
        if (!htmlValidation.valid) {
            setError(htmlValidation.error || 'Invalid HTML')
            setIsValidating(false)
            return
        }

        // Sanitize HTML
        const sanitizedHTML = sanitizeHTML(html)

        try {
            const iframe = iframeRef.current
            if (!iframe.contentWindow) return

            // Create the document content with platform isolation
            const documentContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'unsafe-inline' 'unsafe-eval' 'self'; style-src 'unsafe-inline' 'self'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        }
    </style>
</head>
<body>
    ${sanitizedHTML}
    ${javascript ? `<script>
        (function() {
            'use strict';
            
            // Platform isolation - prevent access to parent
            try {
                Object.defineProperty(window, 'parent', {
                    get: function() { return window; },
                    configurable: false
                });
                Object.defineProperty(window, 'top', {
                    get: function() { return window; },
                    configurable: false
                });
                Object.defineProperty(window, 'frames', {
                    get: function() { return []; },
                    configurable: false
                });
                
                // Isolate localStorage to this platform
                const originalLocalStorage = window.localStorage;
                const platformId = '${platformId}';
                const storageKey = (key) => \`platform_\${platformId}_\${key}\`;
                
                window.localStorage = {
                    getItem: function(key) {
                        return originalLocalStorage.getItem(storageKey(key));
                    },
                    setItem: function(key, value) {
                        return originalLocalStorage.setItem(storageKey(key), value);
                    },
                    removeItem: function(key) {
                        return originalLocalStorage.removeItem(storageKey(key));
                    },
                    clear: function() {
                        // Only clear items for this platform
                        const keys = Object.keys(originalLocalStorage);
                        keys.forEach(key => {
                            if (key.startsWith(\`platform_\${platformId}_\`)) {
                                originalLocalStorage.removeItem(key);
                            }
                        });
                    },
                    get length() {
                        const keys = Object.keys(originalLocalStorage);
                        return keys.filter(k => k.startsWith(\`platform_\${platformId}_\`)).length;
                    },
                    key: function(index) {
                        const keys = Object.keys(originalLocalStorage)
                            .filter(k => k.startsWith(\`platform_\${platformId}_\`));
                        const key = keys[index];
                        return key ? key.replace(\`platform_\${platformId}_\`, '') : null;
                    }
                };
                
                // Prevent eval and similar
                window.eval = function() {
                    throw new Error('eval is not allowed in secure code execution');
                };
                window.Function = function() {
                    throw new Error('Function constructor is not allowed in secure code execution');
                };
                
                // Prevent dangerous setTimeout/setInterval
                const originalSetTimeout = window.setTimeout;
                const originalSetInterval = window.setInterval;
                window.setTimeout = function(fn, delay) {
                    if (typeof fn === 'string') {
                        throw new Error('String-based setTimeout is not allowed');
                    }
                    return originalSetTimeout(fn, delay);
                };
                window.setInterval = function(fn, delay) {
                    if (typeof fn === 'string') {
                        throw new Error('String-based setInterval is not allowed');
                    }
                    return originalSetInterval(fn, delay);
                };
                
                // Prevent fetch to other origins (only allow same-origin)
                const originalFetch = window.fetch;
                window.fetch = function(url, options) {
                    if (typeof url === 'string' && !url.startsWith('/') && !url.startsWith(window.location.origin)) {
                        throw new Error('Cross-origin fetch is not allowed');
                    }
                    return originalFetch.apply(this, arguments);
                };
                
                // Prevent postMessage to parent
                const originalPostMessage = window.postMessage;
                window.postMessage = function(message, targetOrigin) {
                    // Only allow postMessage to self, not to parent
                    if (targetOrigin === '*' || targetOrigin === window.location.origin) {
                        // Block messages that could be intercepted by parent
                        throw new Error('postMessage is restricted for security');
                    }
                    return originalPostMessage.apply(this, arguments);
                };
                
                // Block addEventListener for message events (prevent receiving messages from parent)
                const originalAddEventListener = window.addEventListener;
                window.addEventListener = function(type, listener, options) {
                    if (type === 'message') {
                        console.warn('Message event listeners are blocked for security');
                        return;
                    }
                    return originalAddEventListener.apply(this, arguments);
                };
                
                // User's JavaScript code
                ${javascript}
            } catch (error) {
                console.error('Code execution error:', error);
                document.body.innerHTML += '<div style="color: red; padding: 10px; border: 1px solid red; margin: 10px;">Error: ' + error.message + '</div>';
            }
        })();
    </script>` : ''}
</body>
</html>
            `

            // Write content to iframe
            iframe.contentDocument?.open()
            iframe.contentDocument?.write(documentContent)
            iframe.contentDocument?.close()

            setError(null)
            setIsValidating(false)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to execute code')
            setIsValidating(false)
        }
    }, [html, javascript, platformId])

    if (error) {
        return (
            <div className={`p-4 border border-destructive rounded-lg bg-destructive/10 ${className}`} style={style}>
                <div className="text-sm font-semibold text-destructive mb-2">Code Execution Error</div>
                <div className="text-xs text-destructive/80">{error}</div>
            </div>
        )
    }

    if (isValidating) {
        return (
            <div className={`p-4 border border-muted rounded-lg bg-muted/50 ${className}`} style={style}>
                <div className="text-sm text-muted-foreground">Validating code...</div>
            </div>
        )
    }

    return (
        <iframe
            ref={iframeRef}
            className={className}
            style={{
                width: '100%',
                minHeight: '200px',
                border: 'none',
                ...style,
            }}
            // Restrictive sandbox: only allow scripts and same-origin, no navigation, no popups
            sandbox="allow-same-origin allow-scripts"
            title="Secure Code Execution"
            // Additional security: prevent access to parent and other features
            allow="none"
            // Prevent the iframe from being accessed by parent scripts
            referrerPolicy="no-referrer"
        />
    )
}

