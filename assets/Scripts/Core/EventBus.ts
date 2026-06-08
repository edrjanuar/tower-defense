type EventCallback = (...args: any[]) => void;

interface ListenerEntry {
    callback: EventCallback;
    target: any;  // Context untuk `this` binding
}

/**
 * Global event bus buat komunikasi antar sistem.
 * Support target context binding (seperti Cocos Creator's event system).
 */
export class EventBus {
    
    private static _listeners: Map<string, ListenerEntry[]> = new Map();
    
    /**
     * Subscribe ke event dengan optional target context.
     * @param eventName Nama event
     * @param callback Function yang dipanggil saat event emit
     * @param target Context untuk `this` di dalam callback (optional tapi recommended)
     */
    public static on(eventName: string, callback: EventCallback, target?: any): void {
        if (!this._listeners.has(eventName)) {
            this._listeners.set(eventName, []);
        }
        this._listeners.get(eventName).push({ callback, target });
    }
    
    /**
     * Unsubscribe dari event.
     */
    public static off(eventName: string, callback: EventCallback, target?: any): void {
        const entries = this._listeners.get(eventName);
        if (!entries) return;
        
        const index = entries.findIndex(entry => 
            entry.callback === callback && entry.target === target
        );
        
        if (index !== -1) {
            entries.splice(index, 1);
        }
    }
    
    /**
     * Emit event ke semua subscriber dengan proper `this` binding.
     */
    public static emit(eventName: string, ...args: any[]): void {
        const entries = this._listeners.get(eventName);
        if (!entries) return;
        
        // Iterate over copy buat handle case unsubscribe pas callback jalan
        [...entries].forEach(entry => {
            try {
                if (entry.target) {
                    entry.callback.apply(entry.target, args);  // ← KEY: pakai .apply() buat bind `this`
                } else {
                    entry.callback(...args);
                }
            } catch (error) {
                console.error(`[EventBus] Error in callback for '${eventName}':`, error);
            }
        });
    }
    
    /**
     * Clear semua listener.
     */
    public static clear(): void {
        this._listeners.clear();
    }
}