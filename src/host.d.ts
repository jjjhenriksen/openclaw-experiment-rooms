// Minimal subset of the 2026.12.10 Control UI SDK used here.
// The published runtime exports JS without declarations for this entry point.
declare module "openclaw/plugin-sdk/control-ui" {
  type Session = {sessionKey: string; agentId: string};
  type Host = {
    request<T>(method: string, params?: Record<string, unknown>): Promise<T>;
    sessions: {open(session: Session): void};
    ui: {registerPanel(panel: {
      id: string; label: string;
      mount(container: HTMLElement, context: {host: Host; signal: AbortSignal; props: Session}): {dispose(): void};
    }): () => void};
  };
  export function defineControlUiPlugin(spec: {id: string; activate(host: Host): void}): unknown;
}
declare module "*.css";
declare module "openclaw/plugin-sdk/feature-contract" {
  export function defineFeatureContract<T>(spec: T): T;
}
declare module "openclaw/plugin-sdk/feature-plugin" {
  export function defineFeaturePlugin(spec: {contract: unknown; name: string; description: string; setup(): Record<string, never>}): unknown;
}
