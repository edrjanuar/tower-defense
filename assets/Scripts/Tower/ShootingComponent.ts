import { _decorator, Component, Node } from 'cc';
import { Enemy } from '../Enemy/Enemy';
import { Bullet } from '../Bullet/Bullet';
import { BulletPool } from '../Pooling/BulletPool';
import { TowerData, TowerLevel } from './TowerData';

const { ccclass } = _decorator;

@ccclass('ShootingComponent')
export class ShootingComponent extends Component {
    
    private _bulletPool: BulletPool = null;
    private _towerType: string = '';
    private _towerData: TowerData = null;
    private _currentLevel: TowerLevel = null;
    
    private _cooldown: number = 0;
    
    public configure(
        bulletPool: BulletPool,
        towerType: string,
        towerData: TowerData,
        currentLevel: TowerLevel
    ): void {
        this._bulletPool = bulletPool;
        this._towerType = towerType;
        this._towerData = towerData;
        this._currentLevel = currentLevel;
        this._cooldown = 0;
    }
    
    public setCurrentLevel(level: TowerLevel): void {
        this._currentLevel = level;
    }
    
    update(deltaTime: number) {
        if (this._cooldown > 0) {
            this._cooldown -= deltaTime;
        }
    }
    
    public canShoot(): boolean {
        return this._cooldown <= 0;
    }
    
    public tryShoot(target: Enemy): boolean {
        if (!this.canShoot()) return false;
        if (!target || !target.node.isValid) return false;
        
        this.spawnBullet(target);
        
        // Reset cooldown (fireRate = shots per second)
        this._cooldown = 1.0 / this._currentLevel.fireRate;
        return true;
    }
    
    private spawnBullet(target: Enemy): void {
        if (!this._bulletPool) {
            console.error('[ShootingComponent] BulletPool not configured!');
            return;
        }
        
        const bulletNode = this._bulletPool.spawnByType(this._towerType);
        if (!bulletNode) return;
        
        // Spawn position di tower
        bulletNode.setWorldPosition(this.node.worldPosition);
        
        const bullet = bulletNode.getComponent(Bullet);
        if (!bullet) {
            console.error('[ShootingComponent] Bullet component missing!');
            return;
        }
        
        // Set despawn callback supaya balikin ke pool
        bullet.onDespawn = (node: Node) => {
            this._bulletPool.despawn(node, this._towerType);
        };
        
        // Initialize bullet dengan stats dari tower
        bullet.initialize(
            target,
            this._currentLevel.damage,
            this._currentLevel.bulletSpeed,
            {
                aoeRadius: this._towerData.aoeRadius,
                slowAmount: this._towerData.slowAmount,
                slowDuration: this._towerData.slowDuration
            }
        );
    }
}