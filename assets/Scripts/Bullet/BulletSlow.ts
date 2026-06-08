import { _decorator, Color } from 'cc';
import { Bullet } from './Bullet';

const { ccclass } = _decorator;

@ccclass('BulletSlow')
export class BulletSlow extends Bullet {
    
    protected applyVisual(): void {
        if (!this.sprite) {
            this.sprite = this.getComponent(this.sprite?.constructor as any);
            if (!this.sprite) return;
        }
		
		if (this.sprite.spriteFrame) {
			this.sprite.color = new Color(255, 255, 255, 255);
			return;
		}
		
        this.sprite.color = new Color(120, 200, 255, 255); // Cyan
    }
    
    protected applyDamage(): void {
        // Damage kecil
        this._target.takeDamage(this._damage);
        
        // Apply slow
        if (this._slowAmount > 0 && this._slowDuration > 0) {
            // slowAmount 0.4 berarti enemy gerak 40% lebih lambat
            // jadi multiplier-nya 1 - 0.4 = 0.6
            const multiplier = 1 - this._slowAmount;
            this._target.applySlow(multiplier, this._slowDuration);
        }
    }
}