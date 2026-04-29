import { useState, type ReactNode } from 'react'
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { toast } from 'sonner'
import { AppErrorException } from '@domain/shared/app-error'

const isAppError = (err: unknown): err is AppErrorException => err instanceof AppErrorException

// Single place that surfaces any query/mutation failure as a toast. Mutations and queries share
// it so error UX is uniform: hooks no longer carry their own onError toast, and forms only map
// field errors. Opt a call out with `meta: { silentErrors: true }` when it handles its own UX.
//
// `skipAuth` is true only for queries: an expired-session 401 there triggers the refresh/redirect
// flow, so toasting "Authentication required" on every stale query would be noise. Mutations keep
// Auth errors visible — a 401 from a login attempt is the actual "wrong credentials" message the
// user needs to see.
const notifyError = (
  error: unknown,
  meta: Record<string, unknown> | undefined,
  skipAuth: boolean,
) => {
  if (meta?.silentErrors === true) return
  if (isAppError(error)) {
    if (skipAuth && error.error.kind === 'Auth') return
    toast.error(error.error.message)
  } else if (error instanceof Error) {
    toast.error(error.message)
  }
}

const createQueryClient = () =>
  new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => notifyError(error, query.meta, true),
    }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => notifyError(error, mutation.meta, false),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (isAppError(error) && error.error.kind !== 'Network') return false
          return failureCount < 2
        },
      },
      mutations: {
        retry: false,
      },
    },
  })

export const QueryProvider = ({ children }: { children: ReactNode }) => {
  const [client] = useState(createQueryClient)
  return (
    <QueryClientProvider client={client}>
      {children}
      {import.meta.env.DEV ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  )
}

