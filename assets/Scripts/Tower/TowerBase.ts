import { _decorator, Component, Sprite, Color } from 'cc';
import { TargetingComponent } from './TargetingComponent';
import { ShootingComponent } from './ShootingComponent';
import { TowerData, TowerLevel } from './TowerData';
import { BulletPool } from '../Pooling/BulletPool';
import { EnemyRegistry } from '../Enemy/EnemyRegistry';

const { ccclass, property } = _decorator;

@ccclass('TowerBase')
export class TowerBase extends Component {
    
    @property({ type: Sprite })
    public sprite: Sprite = null;
    
    @property({ type: TargetingComponent })
    public targeting: TargetingComponent = null;
    
    @property({ type: ShootingComponent })
    public shooting: ShootingComponent = null;
    
    private _towerType: string = '';
    private _towerData: TowerData = null;
    private _currentLevelIndex: number = 0;
	private _debugFrameCount: number = 0;
    
    public initialize(towerType: string, data: TowerData, bulletPool: BulletPool): void {
        this._towerType = towerType;
        this._towerData = data;
        this._currentLevelIndex = 0;
        
        const currentLevel = data.levels[0];
        
        this.applyVisualByType(towerType);
        
        if (!this.targeting) this.targeting = this.getComponent(TargetingComponent);
        if (!this.shooting) this.shooting = this.getComponent(ShootingComponent);
        
        if (this.targeting) {
            this.targeting.configure(currentLevel.range, data.targetingMode);
        }
        if (this.shooting) {
            this.shooting.configure(bulletPool, towerType, data, currentLevel);
        }
    }
    
    update(deltaTime: number) {
		if (!this.targeting || !this.shooting) {
			if (this._debugFrameCount === 0) {
				console.error(`[TowerBase] Missing components! targeting=${!!this.targeting}, shooting=${!!this.shooting}`);
				this._debugFrameCount = 1;
			}
			return;
		}
		
		this._debugFrameCount++;
		if (this._debugFrameCount % 60 === 0) {
			const target = this.targeting.findTarget();
			console.log(`[TowerBase ${this._towerType}] target=${target ? 'YES' : 'no'}, active enemies=${EnemyRegistry.getCount()}`);
		}
		
		const target = this.targeting.findTarget();
		if (target) {
			this.shooting.tryShoot(target);
		}
	}
    
    private applyVisualByType(towerType: string): void {
		if (!this.sprite) {
			this.sprite = this.getComponent(Sprite);
			if (!this.sprite) return;
		}
		
		// Kalau sprite frame udah di-set di prefab, gak perlu tinting
		if (this.sprite.spriteFrame) {
			this.sprite.color = new Color(255, 255, 255, 255);
			return;
		}
		
		// Fallback color tinting (kalau sprite frame kosong)
		switch (towerType) {
			case 'arrow': this.sprite.color = new Color(80, 200, 120, 255); break;
			case 'cannon': this.sprite.color = new Color(180, 100, 50, 255); break;
			case 'slow': this.sprite.color = new Color(100, 150, 220, 255); break;
		}
	}
    
    public upgrade(): boolean {
        const nextLevelIndex = this._currentLevelIndex + 1;
        if (nextLevelIndex >= this._towerData.levels.length) {
            console.log('[TowerBase] Already max level');
            return false;
        }
        
        this._currentLevelIndex = nextLevelIndex;
        const newLevel = this._towerData.levels[nextLevelIndex];
        
        this.targeting?.setRange(newLevel.range);
        this.shooting?.setCurrentLevel(newLevel);
        
        return true;
    }
    
    public getTowerType(): string {
        return this._towerType;
    }
    
    public getCurrentLevelIndex(): number {
        return this._currentLevelIndex;
    }
}