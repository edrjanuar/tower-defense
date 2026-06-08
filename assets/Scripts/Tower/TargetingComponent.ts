import { _decorator, Component, Vec3 } from 'cc';
import { Enemy } from '../Enemy/Enemy';
import { EnemyRegistry } from '../Enemy/EnemyRegistry';

const { ccclass } = _decorator;

export type TargetingMode = 'nearest' | 'strongest' | 'first' | 'last';

@ccclass('TargetingComponent')
export class TargetingComponent extends Component {
    
    private _range: number = 150;
    private _mode: TargetingMode = 'nearest';
    
    public configure(range: number, mode: TargetingMode): void {
        this._range = range;
        this._mode = mode;
    }
    
    public setRange(range: number): void {
        this._range = range;
    }
    
    public getRange(): number {
        return this._range;
    }
    
    /**
     * Cari target sesuai mode. Return null kalau nggak ada target dalam range.
     */
    public findTarget(): Enemy | null {
        const towerPos = this.node.worldPosition;
        const enemies = EnemyRegistry.getActiveEnemies();
        
        // Filter enemy dalam range
        const inRange = enemies.filter(enemy => {
            if (!enemy || !enemy.node.isValid) return false;
            const distance = Vec3.distance(towerPos, enemy.node.worldPosition);
            return distance <= this._range;
        });
        
        if (inRange.length === 0) return null;
        
        // Pilih berdasarkan mode
        switch (this._mode) {
            case 'nearest':
                return this.findNearest(inRange, towerPos);
            case 'strongest':
                return this.findStrongest(inRange);
            case 'first':
                return this.findFirst(inRange);
            case 'last':
                return this.findLast(inRange);
            default:
                return inRange[0];
        }
    }
    
    private findNearest(enemies: Enemy[], towerPos: Vec3): Enemy {
        let nearest = enemies[0];
        let minDist = Vec3.distance(towerPos, nearest.node.worldPosition);
        
        for (let i = 1; i < enemies.length; i++) {
            const dist = Vec3.distance(towerPos, enemies[i].node.worldPosition);
            if (dist < minDist) {
                minDist = dist;
                nearest = enemies[i];
            }
        }
        return nearest;
    }
    
    private findStrongest(enemies: Enemy[]): Enemy {
        let strongest = enemies[0];
        for (let i = 1; i < enemies.length; i++) {
            if (enemies[i].getCurrentHp() > strongest.getCurrentHp()) {
                strongest = enemies[i];
            }
        }
        return strongest;
    }
    
    private findFirst(enemies: Enemy[]): Enemy {
        // Yang paling dekat ke goal (progress tertinggi)
        let first = enemies[0];
        for (let i = 1; i < enemies.length; i++) {
            if (enemies[i].getProgressToGoal() > first.getProgressToGoal()) {
                first = enemies[i];
            }
        }
        return first;
    }
    
    private findLast(enemies: Enemy[]): Enemy {
        // Yang paling jauh dari goal (progress terkecil)
        let last = enemies[0];
        for (let i = 1; i < enemies.length; i++) {
            if (enemies[i].getProgressToGoal() < last.getProgressToGoal()) {
                last = enemies[i];
            }
        }
        return last;
    }
}