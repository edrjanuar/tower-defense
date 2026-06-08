import { _decorator, Component, Prefab, Node } from 'cc';
import { ObjectPool } from './ObjectPool';

const { ccclass, property } = _decorator;

@ccclass('EnemyPool')
export class EnemyPool extends Component {
    
    @property({ type: Prefab, tooltip: 'Enemy prefab buat di-pool' })
    public enemyPrefab: Prefab = null;
    
    @property({ type: Node, tooltip: 'Parent node buat instance enemy' })
    public enemyContainer: Node = null;
    
    @property({ tooltip: 'Pre-create berapa instance saat startup' })
    public prewarmCount: number = 15;
    
    private _pool: ObjectPool = null;
    
    onLoad() {
        if (!this.enemyPrefab) {
            console.error('[EnemyPool] enemyPrefab not assigned!');
            return;
        }
        if (!this.enemyContainer) {
            console.error('[EnemyPool] enemyContainer not assigned!');
            return;
        }
        
        this._pool = new ObjectPool(this.enemyPrefab, this.enemyContainer, this.prewarmCount);
    }
    
    public spawn(): Node {
        if (!this._pool) {
            console.error('[EnemyPool] Pool not initialized!');
            return null;
        }
        return this._pool.get();
    }
    
    public despawn(node: Node): void {
        if (!this._pool || !node) return;
        this._pool.release(node);
    }
    
    public getStats() {
        return this._pool?.getStats() ?? { available: 0, active: 0, total: 0 };
    }
}