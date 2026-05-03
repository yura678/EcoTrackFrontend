import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  type ILogger,
  LogLevel,
} from '@microsoft/signalr'

export type ComplianceHubEvent =
  | 'ComplianceEventOpened'
  | 'ComplianceEventClosed'
  | 'ComplianceEventInvestigating'
  | 'ComplianceEventReopened'

interface StartOptions {
  readonly getToken: () => string | null
  readonly onEvent: (event: ComplianceHubEvent, payload: unknown) => void
  readonly onConnected?: () => void
  readonly onDisconnected?: (error?: Error) => void
}

let connection: HubConnection | null = null

const hubUrl = () => `${import.meta.env.VITE_HUB_BASE_URL ?? ''}/hubs/compliance`

// React 19 StrictMode mounts → unmounts each effect twice in dev, which aborts the
// in-flight SignalR negotiation. Both SignalR's internal logger and our own catch fire
// loud errors for that benign race. Filter the abort message out of the internal logger
// so dev console stays useful — real connection problems still log normally.
const quietLogger: ILogger = {
  log(level, message) {
    if (level < LogLevel.Information) return
    if (
      level <= LogLevel.Error &&
      typeof message === 'string' &&
      message.includes('connection was stopped during negotiation')
    ) {
      return
    }
    const tag = `[signalr ${LogLevel[level]}]`
    if (level >= LogLevel.Error) console.error(tag, message)
    else if (level >= LogLevel.Warning) console.warn(tag, message)
    else console.info(tag, message)
  },
}

export const complianceHub = {
  isConnected(): boolean {
    return connection?.state === HubConnectionState.Connected
  },

  async start(opts: StartOptions): Promise<void> {
    // Guard against StrictMode's mount→cleanup→mount race: in React 18 dev, useEffect
    // fires twice synchronously. Previously the guard only checked the post-await
    // `connection` field, so the second call would see null (await of #1 not yet
    // resolved) and build a SECOND HubConnection. Both connections would subscribe to
    // ComplianceEventOpened and toast fired twice. Assigning `connection` BEFORE the
    // await blocks the second call in the same tick.
    if (connection) return

    const conn = new HubConnectionBuilder()
      .withUrl(hubUrl(), {
        accessTokenFactory: () => opts.getToken() ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(import.meta.env.DEV ? quietLogger : LogLevel.Warning)
      .build()
    connection = conn

    conn.on('ComplianceEventOpened', (payload: unknown) => opts.onEvent('ComplianceEventOpened', payload))
    conn.on('ComplianceEventClosed', (payload: unknown) => opts.onEvent('ComplianceEventClosed', payload))
    conn.on('ComplianceEventInvestigating', (payload: unknown) =>
      opts.onEvent('ComplianceEventInvestigating', payload),
    )
    conn.on('ComplianceEventReopened', (payload: unknown) =>
      opts.onEvent('ComplianceEventReopened', payload),
    )
    if (opts.onDisconnected) conn.onclose((err) => opts.onDisconnected!(err as Error | undefined))

    try {
      await conn.start()
      opts.onConnected?.()
    } catch (err) {
      // StrictMode mount→unmount cancels the in-flight negotiation; the next mount reconnects
      // cleanly, so swallow that benign abort and only log genuine connection failures.
      const aborted =
        err instanceof Error &&
        (err.name === 'AbortError' ||
          err.message.includes('connection was stopped during negotiation'))
      if (!aborted) console.error('[hub] start failed', err)
      // Release the slot so the next start() attempt (e.g. token refresh) can try again.
      if (connection === conn) connection = null
      opts.onDisconnected?.(err as Error)
    }
  },

  async stop(): Promise<void> {
    const conn = connection
    if (!conn) return
    // Release the slot first so a concurrent start() in StrictMode's re-mount can rebuild
    // a fresh connection without waiting for the in-flight stop() to drain.
    connection = null
    try {
      await conn.stop()
    } catch {
      // Ignore — connection might already be Disconnected; cleanup is best-effort.
    }
  },
}
