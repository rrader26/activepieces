import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';

type InsertMentionHandler = (propertyPath: string) => void;

interface FlobyteMentionContextType {
    insertMentionHandler: InsertMentionHandler | null;
    setInsertMentionHandler: (handler: InsertMentionHandler | null) => void;
}

const FlobyteMentionContext = createContext<FlobyteMentionContextType | undefined>(undefined);

export const FlobyteMentionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // Use a ref to store the handler so it persists across re-renders
    const handlerRef = useRef<InsertMentionHandler | null>(null);
    const [insertMentionHandler, setInsertMentionHandlerState] = useState<InsertMentionHandler | null>(null);

    // Wrap setInsertMentionHandler to add logging and update both ref and state
    const wrappedSetInsertMentionHandler = useCallback((handler: InsertMentionHandler | null) => {
        console.log('[FlobyteMentionProvider] setInsertMentionHandler called:', {
            hasHandler: !!handler,
            handlerType: typeof handler,
        });
        handlerRef.current = handler;
        setInsertMentionHandlerState(handler);
    }, []);

    // Create a stable getter that always returns the current handler from ref
    const getInsertMentionHandler = useCallback(() => {
        return handlerRef.current;
    }, []);

    // Log when handler changes
    useEffect(() => {
        console.log('[FlobyteMentionProvider] insertMentionHandler state changed:', {
            hasHandler: !!insertMentionHandler,
            handlerType: typeof insertMentionHandler,
            refHasHandler: !!handlerRef.current,
        });
        
        // Log stack trace to see what's clearing it
        if (!insertMentionHandler && handlerRef.current) {
            console.warn('[FlobyteMentionProvider] State is null but ref has handler - restoring from ref');
            setInsertMentionHandlerState(handlerRef.current);
        }
    }, [insertMentionHandler]);

    return (
        <FlobyteMentionContext.Provider
            value={{
                insertMentionHandler: insertMentionHandler || handlerRef.current,
                setInsertMentionHandler: wrappedSetInsertMentionHandler,
            }}
        >
            {children}
        </FlobyteMentionContext.Provider>
    );
};

export const useFlobyteMentionContext = () => {
    const context = useContext(FlobyteMentionContext);
    if (!context) {
        // Return a safe default instead of throwing
        return {
            insertMentionHandler: null,
            setInsertMentionHandler: () => {},
        };
    }
    return context;
};

