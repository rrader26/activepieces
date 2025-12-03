import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

type InsertMentionHandler = (propertyPath: string) => void;

interface FlobyteMentionContextType {
    insertMentionHandler: InsertMentionHandler | null;
    setInsertMentionHandler: (handler: InsertMentionHandler | null) => void;
}

const FlobyteMentionContext = createContext<FlobyteMentionContextType | undefined>(undefined);

export const FlobyteMentionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [insertMentionHandler, setInsertMentionHandler] = useState<InsertMentionHandler | null>(null);

    return (
        <FlobyteMentionContext.Provider
            value={{
                insertMentionHandler,
                setInsertMentionHandler,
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

