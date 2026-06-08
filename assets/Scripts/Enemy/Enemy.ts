import { _decorator, Component, Sprite, Color, tween, Vec3, Node } from 'cc';
import { EnemyMovement } from './EnemyMovement';
import { EnemyState } from './EnemyState';
import { EnemyData } from './EnemyData';
import { Waypoint } from '../Path/Waypoint';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';
import { EnemyRegistry } from './EnemyRegistry';

const { ccclass, property } = _decorator;

@ccclass('Enemy')
export class Enemy extends Component {
    
    @property({ type: Sprite, tooltip: 'Sprite untuk visual enemy' })
    public sprite: Sprite = null;
    
    @property({ type: EnemyMovement, tooltip: 'Komponen movement' })
    public movement: EnemyMovement = null;
	
	// === Callbacks ===
	public onDespawn: (node: Node) => void = null;
    
    // === Internal State ===
    private _enemyData: EnemyData = null;
    private _enemyType: string = '';
    private _currentHp: number = 0;
    private _maxHp: number = 0;
    private _state: EnemyState = EnemyState.IDLE;
    private _isDead: boolean = false;
    
    // === Initialization ===
    
    public initialize(enemyType: string, data: EnemyData, waypoints: Waypoint[]): void {
        this._enemyType = enemyType;
        this._enemyData = data;
        this._currentHp = data.hp;
        this._maxHp = data.hp;
        this._isDead = false;
        
        // Set scale dari data
        const scale = data.scale ?? 1.0;
        this.node.setScale(scale, scale, 1);
        
        // Color per type buat visual differentiation (sementara sebelum ada texture)
        this.applyVisualByType(enemyType);
        
        // Inisialisasi movement
        if (!this.movement) {
            this.movement = this.getComponent(EnemyMovement);
        }
        
        if (this.movement) {
            this.movement.initialize(waypoints, data.speed);
            this.movement.onReachGoal = () => this.onReachedGoal();
        } else {
            console.error('[Enemy] EnemyMovement component not found!');
        }
        
        this.setState(EnemyState.WALKING);
		
		// === BARU: Register ke registry ===
		EnemyRegistry.register(this);
    }
    
    private applyVisualByType(enemyType: string): void {
        if (!this.sprite) {
            this.sprite = this.getComponent(Sprite);
            if (!this.sprite) return;
        }
        
        // Sementara pakai color coding, nanti diganti texture asli
        switch (enemyType) {
            case 'grunt':
                this.sprite.color = new Color(200, 200, 200, 255); // Abu putih
                break;
            case 'fast':
                this.sprite.color = new Color(100, 220, 255, 255); // Biru muda
                break;
            case 'tank':
                this.sprite.color = new Color(180, 80, 80, 255);   // Merah gelap
                break;
            default:
                this.sprite.color = new Color(255, 255, 255, 255);
        }
    }
    
    // === Damage ===
    
    public takeDamage(amount: number): void {
        if (this._isDead) return;
        
        this._currentHp -= amount;
        
        // Visual feedback: flash putih sebentar
        this.flashDamage();
        
        if (this._currentHp <= 0) {
            this.die();
        }
    }
    
    private flashDamage(): void {
        if (!this.sprite) return;
        
        const originalColor = this.sprite.color.clone();
        this.sprite.color = new Color(255, 255, 255, 255);
        
        // Reset color setelah 100ms
        this.scheduleOnce(() => {
            if (this.sprite && !this._isDead) {
                this.applyVisualByType(this._enemyType);
            }
        }, 0.1);
    }
    
    // === Death & Goal ===
    
    private die(): void {
        if (this._isDead) return;
        
        this._isDead = true;
        this.setState(EnemyState.DYING);
        this.movement?.stopMoving();
        
        // Emit kill event (UI & GameManager dengerin ini)
        EventBus.emit(GameEvents.ENEMY_KILLED, {
            enemyType: this._enemyType,
            reward: this._enemyData.reward,
            position: this.node.position.clone()
        });
        
        // Death animation: scale down + fade out, lalu destroy
        tween(this.node)
            .to(0.3, { scale: new Vec3(0.1, 0.1, 1) }, { easing: 'backIn' })
            .call(() => {
                this.despawnToPool();
            })
            .start();
    }
    
    private onReachedGoal(): void {
        if (this._isDead) return;
        
        this.setState(EnemyState.REACHED_GOAL);
        this._isDead = true;
        
        // Emit event (GameManager handle pengurangan lives)
        EventBus.emit(GameEvents.ENEMY_REACHED_BASE, {
            enemyType: this._enemyType,
            damage: this._enemyData.damageToBase
        });
        
        // Disappear animation
        tween(this.node)
            .to(0.2, { scale: new Vec3(1.5, 1.5, 1) })
            .to(0.2, { scale: new Vec3(0, 0, 1) })
            .call(() => {
                this.despawnToPool();
            })
            .start();
    }
	
	private despawnToPool(): void {
		EnemyRegistry.unregister(this);  // ← BARU
		// Reset scale (karena tween bikin jadi 0)
		this.node.setScale(1, 1, 1);
		
		if (this.onDespawn) {
			this.onDespawn(this.node);
		} else {
			// Fallback kalau callback nggak di-set
			this.node.destroy();
		}
	}
    
    // === State Management ===
    
    private setState(newState: EnemyState): void {
        if (this._state === newState) return;
        this._state = newState;
    }
    
    public getState(): EnemyState {
        return this._state;
    }
    
    // === Getters ===
    
    public getCurrentHp(): number {
        return this._currentHp;
    }
    
    public getMaxHp(): number {
        return this._maxHp;
    }
    
    public getEnemyType(): string {
        return this._enemyType;
    }
    
    public isDead(): boolean {
        return this._isDead;
    }
    
    public getProgressToGoal(): number {
        return this.movement?.getProgressToGoal() ?? 0;
    }
    
    // === Slow Effect Wrapper ===
    
    public applySlow(multiplier: number, duration: number): void {
        if (this._isDead) return;
        this.movement?.applySlow(multiplier, duration);
        this.setState(EnemyState.SLOWED);
        
        // Auto-revert state setelah duration
        this.scheduleOnce(() => {
            if (!this._isDead && this._state === EnemyState.SLOWED) {
                this.setState(EnemyState.WALKING);
            }
        }, duration);
    }
}