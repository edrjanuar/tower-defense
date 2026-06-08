import { _decorator, Component, Prefab, Node } from 'cc';
import { ObjectPool } from './ObjectPool';

const { ccclass, property } = _decorator;

@ccclass('BulletPool')
export class BulletPool extends Component {
    
    @property({ type: Prefab, tooltip: 'Bullet arrow prefab' })
    public bulletArrowPrefab: Prefab = null;
    
    @property({ type: Prefab, tooltip: 'Bullet cannon (AoE) prefab' })
    public bulletCannonPrefab: Prefab = null;
    
    @property({ type: Prefab, tooltip: 'Bullet slow prefab' })
    public bulletSlowPrefab: Prefab = null;
    
    @property({ type: Node, tooltip: 'Parent untuk semua bullet instance' })
    public bulletContainer: Node = null;
    
    @property({ tooltip: 'Pre-create berapa bullet per type' })
    public prewarmPerType: number = 10;
    
    private _arrowPool: ObjectPool = null;
    private _cannonPool: ObjectPool = null;
    private _slowPool: ObjectPool = null;
    
    onLoad() {
        if (!this.bulletContainer) {
            console.error('[BulletPool] bulletContainer not assigned!');
            return;
        }
        
        if (this.bulletArrowPrefab) {
            this._arrowPool = new ObjectPool(this.bulletArrowPrefab, this.bulletContainer, this.prewarmPerType);
        }
        if (this.bulletCannonPrefab) {
            this._cannonPool = new ObjectPool(this.bulletCannonPrefab, this.bulletContainer, this.prewarmPerType);
        }
        if (this.bulletSlowPrefab) {
            this._slowPool = new ObjectPool(this.bulletSlowPrefab, this.bulletContainer, this.prewarmPerType);
        }
    }
    
    public spawnArrow(): Node {
        return this._arrowPool?.get() ?? null;
    }
    
    public spawnCannon(): Node {
        return this._cannonPool?.get() ?? null;
    }
    
    public spawnSlow(): Node {
        return this._slowPool?.get() ?? null;
    }
    
    public spawnByType(towerType: string): Node {
        switch (towerType) {
            case 'arrow': return this.spawnArrow();
            case 'cannon': return this.spawnCannon();
            case 'slow': return this.spawnSlow();
            default:
                console.warn(`[BulletPool] Unknown tower type: ${towerType}`);
                return this.spawnArrow();
        }
    }
    
    public despawn(node: Node, towerType: string): void {
        switch (towerType) {
            case 'arrow': this._arrowPool?.release(node); break;
            case 'cannon': this._cannonPool?.release(node); break;
            case 'slow': this._slowPool?.release(node); break;
        }
    }
}