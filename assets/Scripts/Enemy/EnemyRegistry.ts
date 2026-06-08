import { Enemy } from './Enemy';

/**
 * Global registry buat semua active enemies.
 * Tower butuh tau siapa aja yang bisa di-target.
 */
export class EnemyRegistry {
    
    private static _activeEnemies: Set<Enemy> = new Set();
    
    public static register(enemy: Enemy): void {
        this._activeEnemies.add(enemy);
		console.log(`[EnemyRegistry] Registered ${enemy.getEnemyType()}. Total: ${this._activeEnemies.size}`);
    }
    
    public static unregister(enemy: Enemy): void {
        this._activeEnemies.delete(enemy);
		console.log(`[EnemyRegistry] Unregistered. Total: ${this._activeEnemies.size}`);
    }
    
    public static getActiveEnemies(): Enemy[] {
        return Array.from(this._activeEnemies).filter(e => e && e.isValid && !e.isDead());
    }
    
    public static clear(): void {
        this._activeEnemies.clear();
    }
    
    public static getCount(): number {
        return this._activeEnemies.size;
    }
}