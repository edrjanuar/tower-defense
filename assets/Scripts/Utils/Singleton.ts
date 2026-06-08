import { Component } from 'cc';

/**
 * Base singleton component untuk Cocos Creator.
 * Inherit dari ini buat manager yang harus single-instance.
 */
export class Singleton<T extends Component> extends Component {
    
    private static _instances: Map<string, Component> = new Map();
    
    public static getInstance<T extends Component>(this: new (...args: any[]) => T): T {
        const className = this.name;
        const instance = Singleton._instances.get(className);
        
        if (!instance) {
            console.error(`[Singleton] ${className} instance not found! Pastikan component-nya udah attached ke node di scene.`);
            return null;
        }
        
        return instance as T;
    }
    
    protected registerInstance(): void {
        const className = this.constructor.name;
        
        if (Singleton._instances.has(className)) {
            console.warn(`[Singleton] ${className} already registered. Destroying duplicate.`);
            this.node.destroy();
            return;
        }
        
        Singleton._instances.set(className, this);
    }
    
    protected unregisterInstance(): void {
        const className = this.constructor.name;
        Singleton._instances.delete(className);
    }
}