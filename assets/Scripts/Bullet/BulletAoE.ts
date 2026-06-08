import { _decorator, Color, Vec3 } from 'cc';
import { Bullet } from './Bullet';
import { EnemyRegistry } from '../Enemy/EnemyRegistry';

const { ccclass } = _decorator;

@ccclass('BulletAoE')
export class BulletAoE extends Bullet {
    
    protected applyVisual(): void {
        if (!this.sprite) {
            this.sprite = this.getComponent(this.sprite?.constructor as any);
            if (!this.sprite) return;
        }
		
		if (this.sprite.spriteFrame) {
			this.sprite.color = new Color(255, 255, 255, 255);
			return;
		}
		
        this.sprite.color = new Color(255, 120, 60, 255); // Orange
    }
    
    protected applyDamage(): void {
        if (this._aoeRadius <= 0) {
            // Fallback single target
            super.applyDamage();
            return;
        }
        
        // Cari semua enemy dalam radius
        const impactPos = this.node.worldPosition;
        const enemies = EnemyRegistry.getActiveEnemies();
        let hitCount = 0;
        
        for (const enemy of enemies) {
            if (!enemy || !enemy.node.isValid) continue;
            const distance = Vec3.distance(impactPos, enemy.node.worldPosition);
            if (distance <= this._aoeRadius) {
                enemy.takeDamage(this._damage);
                hitCount++;
            }
        }
        
        if (hitCount > 1) {
            console.log(`[BulletAoE] Hit ${hitCount} enemies in AoE`);
        }
    }
}