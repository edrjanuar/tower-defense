import { Node, Prefab, instantiate } from 'cc';

/**
 * Generic object pool buat Cocos Creator nodes.
 * Reuse instance daripada instantiate/destroy terus-menerus.
 */
export class ObjectPool {
    
    private _prefab: Prefab = null;
    private _container: Node = null;
    private _available: Node[] = [];
    private _activeCount: number = 0;
    
    constructor(prefab: Prefab, container: Node, prewarmCount: number = 0) {
        this._prefab = prefab;
        this._container = container;
        
        if (prewarmCount > 0) {
            this.prewarm(prewarmCount);
        }
    }
    
    /**
     * Pre-create N instances pas startup.
     */
    public prewarm(count: number): void {
        for (let i = 0; i < count; i++) {
            const node = instantiate(this._prefab);
            node.setParent(this._container);
            node.active = false;
            this._available.push(node);
        }
        console.log(`[ObjectPool] Prewarmed ${count} instances of ${this._prefab.name}`);
    }
    
    /**
     * Ambil instance dari pool. Kalau pool kosong, instantiate baru.
     */
    public get(): Node {
        let node: Node;
        
        if (this._available.length > 0) {
            node = this._available.pop();
        } else {
            // Pool kosong, bikin baru (auto-expand)
            node = instantiate(this._prefab);
            node.setParent(this._container);
            console.log(`[ObjectPool] Pool kosong, instantiate baru. Total active: ${this._activeCount + 1}`);
        }
        
        node.active = true;
        this._activeCount++;
        return node;
    }
    
    /**
     * Kembalikan instance ke pool. Deactivate, tapi nggak destroy.
     */
    public release(node: Node): void {
        if (!node || !node.isValid) return;
        
        node.active = false;
        this._available.push(node);
        this._activeCount--;
        
        if (this._activeCount < 0) this._activeCount = 0;
    }
    
    /**
     * Get statistik pool — useful untuk debugging.
     */
    public getStats(): { available: number, active: number, total: number } {
        return {
            available: this._available.length,
            active: this._activeCount,
            total: this._available.length + this._activeCount
        };
    }
    
    /**
     * Destroy seluruh pool — call pas scene cleanup.
     */
    public destroy(): void {
        this._available.forEach(node => {
            if (node && node.isValid) {
                node.destroy();
            }
        });
        this._available = [];
        this._activeCount = 0;
    }
}