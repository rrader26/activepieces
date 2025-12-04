import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, X, Minimize2, Maximize2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { flobyteApi } from '../lib/flobyte-api'

interface FlobyteChatbotEmbedProps {
    flowId: string
    apiUrl?: string
    theme?: 'light' | 'dark'
    primaryColor?: string
    title?: string
    placeholder?: string
    className?: string
}

export const FlobyteChatbotEmbed: React.FC<FlobyteChatbotEmbedProps> = ({
    flowId,
    apiUrl = '/api/v1',
    theme = 'light',
    primaryColor = '#3b82f6',
    title = 'Chat Assistant',
    placeholder = 'Type your message...',
    className,
}) => {
    const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>>([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isMinimized, setIsMinimized] = useState(false)
    const [chatId] = useState(() => `chat-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const scrollAreaRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const handleSend = async () => {
        if (!input.trim() || isLoading) return

        const userMessage = input.trim()
        setInput('')
        setIsLoading(true)

        // Add user message
        setMessages((prev) => [...prev, { role: 'user', content: userMessage, timestamp: new Date() }])

        try {
            const response = await flobyteApi.executeFlow(flowId, {
                question: userMessage,
                chatId,
                history: messages.map((msg) => ({
                    role: msg.role === 'user' ? 'userMessage' : 'apiMessage',
                    content: msg.content,
                })),
                streaming: false,
            })

            const assistantMessage = typeof response.result === 'string'
                ? response.result
                : response.result?.text || response.result?.answer || JSON.stringify(response.result)

            setMessages((prev) => [...prev, { role: 'assistant', content: assistantMessage, timestamp: new Date() }])
        } catch (error: any) {
            setMessages((prev) => [
                ...prev,
                { role: 'assistant', content: `Error: ${error.message || 'Failed to get response'}`, timestamp: new Date() },
            ])
        } finally {
            setIsLoading(false)
        }
    }

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    if (isMinimized) {
        return (
            <div
                className={cn('fixed bottom-4 right-4 z-50', className)}
                style={{ color: primaryColor }}
            >
                <Button
                    onClick={() => setIsMinimized(false)}
                    className="rounded-full shadow-lg"
                    style={{ backgroundColor: primaryColor }}
                >
                    <Maximize2 className="h-5 w-5" />
                </Button>
            </div>
        )
    }

    return (
        <div
            className={cn(
                'fixed bottom-4 right-4 z-50 w-96 h-[600px] rounded-lg shadow-2xl flex flex-col',
                theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900',
                className
            )}
            style={{ borderColor: primaryColor }}
        >
            {/* Header */}
            <div
                className="flex items-center justify-between p-4 rounded-t-lg"
                style={{ backgroundColor: primaryColor, color: 'white' }}
            >
                <h3 className="font-semibold">{title}</h3>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsMinimized(true)}
                    className="h-6 w-6 p-0 text-white hover:bg-white/20"
                >
                    <Minimize2 className="h-4 w-4" />
                </Button>
            </div>

            {/* Messages */}
            <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
                <div className="space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center text-muted-foreground py-8">
                            <p>Start a conversation</p>
                        </div>
                    )}
                    {messages.map((message, index) => (
                        <div
                            key={index}
                            className={cn(
                                'flex',
                                message.role === 'user' ? 'justify-end' : 'justify-start'
                            )}
                        >
                            <div
                                className={cn(
                                    'max-w-[80%] rounded-lg px-4 py-2',
                                    message.role === 'user'
                                        ? 'rounded-br-none'
                                        : 'rounded-bl-none',
                                    message.role === 'user'
                                        ? theme === 'dark'
                                            ? 'bg-gray-800'
                                            : 'bg-gray-100'
                                        : theme === 'dark'
                                        ? 'bg-gray-700'
                                        : 'bg-gray-200'
                                )}
                            >
                                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className={cn(
                                'max-w-[80%] rounded-lg rounded-bl-none px-4 py-2',
                                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                            )}>
                                <p className="text-sm">Thinking...</p>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-4 border-t">
                <div className="flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={placeholder}
                        disabled={isLoading}
                        className="flex-1"
                    />
                    <Button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        style={{ backgroundColor: primaryColor }}
                    >
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    )
}

