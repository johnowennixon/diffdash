export type Callback = () => void
export type CallbackPromise = () => Promise<void>
export type CallbackPort = (port: number) => void
export type CallbackResult = (success: boolean) => void
