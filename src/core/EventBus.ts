type EventMap = object;
type Listener<Payload> = (payload: Payload) => void | Promise<void>;

export class EventBus<Events extends EventMap> {
  private readonly listeners = new Map<keyof Events, Set<Listener<any>>>();

  on<K extends keyof Events>(eventName: K, listener: Listener<Events[K]>): void {
    const current = this.listeners.get(eventName) ?? new Set();
    current.add(listener as Listener<any>);
    this.listeners.set(eventName, current);
  }

  async emit<K extends keyof Events>(eventName: K, payload: Events[K]): Promise<void> {
    const listeners = this.listeners.get(eventName);
    if (!listeners) {
      return;
    }

    for (const listener of listeners) {
      await listener(payload);
    }
  }
}
