'use client'

import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

export default function QueryProvider({ children }: { children: React.ReactNode }) {
    // useState garante que um único QueryClient é criado por montagem,
    // evitando que seja recriado em re-renders e compartilhado entre requests no servidor.
    const [queryClient] = useState( () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 30_000,       // 30s antes de considerar dado stale
                        retry: 1,                // 1 retry em caso de erro
                        refetchOnWindowFocus: false,
                    },
                },
            }),
    )

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    )
}