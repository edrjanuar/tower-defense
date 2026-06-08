import { _decorator, Component, Sprite, Color, Vec3, Node } from 'cc';
import { Enemy } from '../Enemy/Enemy';

const { ccclass, property } = _decorator;

@ccclass('Bullet')
export class Bullet extends Component {
    
    @property({ type: Sprite })
    public sprite: Sprite = null;
    
    // === Bullet stats (configured per shot) ===
    protected _target: Enemy = null;
    protected _damage: number = 10;
    protected _speed: number = 400;
    protected _isActive: boolean = false;
    
    // AoE & special effects (subclass override)
    protected _aoeRadius: number = 0;
    protected _slowAmount: number = 0;
    protected _slowDuration: number = 0;
    
    // Hit threshold
    protected readonly HIT_THRESHOLD: number = 8.0;
    
    // === Callback ===
    public onDespawn: (node: Node) => void = null;
    
    // === Initialization ===
    
    public initialize(
        target: Enemy, 
        damage: number, 
        speed: number,
        config?: { aoeRadius?: number, slowAmount?: number, slowDuration?: number }
    ): void {
        this._target = target;
        this._damage = damage;
        this._speed = speed;
        this._isActive = true;
        
        // Special config
        this._aoeRadius = config?.aoeRadius ?? 0;
        this._slowAmount = config?.slowAmount ?? 0;
        this._slowDuration = config?.slowDuration ?? 0;
        
        // Visual default — bisa di-override subclass
        this.applyVisual();
    }
    
    protected applyVisual(): void {
        if (!this.sprite) {
            this.sprite = this.getComponent(Sprite);
            if (!this.sprite) return;
        }
        
		if (this.sprite.spriteFrame) {
			this.sprite.color = new Color(255, 255, 255, 255);
			return;
		}
    
		this.sprite.color = new Color(255, 220, 100, 255);
    }
    
    // === Update ===
    
    update(deltaTime: number) {
        if (!this._isActive) return;
        if (!this._target || !this._target.node.isValid || this._target.isDead()) {
            // Target hilang/mati — bullet despawn
            this.despawn();
            return;
        }
        
        this.moveTowardTarget(deltaTime);
    }
    
    protected moveTowardTarget(deltaTime: number): void {
        const currentPos = this.node.worldPosition;
        const targetPos = this._target.node.worldPosition;
        
        const direction = new Vec3(
            targetPos.x - currentPos.x,
            targetPos.y - currentPos.y,
            0
        );
        const distance = direction.length();
        
        // Hit!
        if (distance <= this.HIT_THRESHOLD) {
            this.onHit();
            return;
        }
        
        direction.normalize();
        const moveDistance = this._speed * deltaTime;
        const actualMove = Math.min(moveDistance, distance);
        
        // Update position (worldPosition, bukan position, karena bullet langsung di Canvas)
        const newPos = new Vec3(
            currentPos.x + direction.x * actualMove,
            currentPos.y + direction.y * actualMove,
            currentPos.z
        );
        this.node.setWorldPosition(newPos);
    }
    
    // === Hit & Damage ===
    
    protected onHit(): void {
        if (!this._target || !this._target.node.isValid) {
            this.despawn();
            return;
        }
        
        this.applyDamage();
        this.despawn();
    }
    
    protected applyDamage(): void {
        // Default: single target damage
        this._target.takeDamage(this._damage);
    }
    
    // === Despawn ===
    
    protected despawn(): void {
        this._isActive = false;
        this._target = null;
        
        if (this.onDespawn) {
            this.onDespawn(this.node);
        } else {
            this.node.destroy();
        }
    }
}