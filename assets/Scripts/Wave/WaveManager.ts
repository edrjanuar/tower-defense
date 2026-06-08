import { _decorator, Component, Node } from 'cc';
import { GameManager } from '../Core/GameManager';
import { PathManager } from '../Path/PathManager';
import { EnemyPool } from '../Pooling/EnemyPool';
import { Enemy } from '../Enemy/Enemy';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';
import { WaveData, SpawnGroup } from './WaveData';

const { ccclass, property } = _decorator;

@ccclass('WaveManager')
export class WaveManager extends Component {
    
    @property({ type: PathManager })
    public pathManager: PathManager = null;
    
    @property({ type: EnemyPool })
    public enemyPool: EnemyPool = null;
    
    // === Internal State ===
    private _activeEnemies: Set<Enemy> = new Set();
    private _waveInProgress: boolean = false;
    private _enemiesSpawned: number = 0;
    private _enemiesTotal: number = 0;
    private _enemiesKilledOrEscaped: number = 0;
    
    // === Lifecycle ===
    
    onLoad() {
        EventBus.on(GameEvents.WAVE_STARTED, this.onWaveStarted, this);
		EventBus.on(GameEvents.GAME_RESTART_REQUESTED, this.onRestartRequested, this);
    }
    
    onDestroy() {
        EventBus.off(GameEvents.WAVE_STARTED, this.onWaveStarted);
		EventBus.off(GameEvents.GAME_RESTART_REQUESTED, this.onRestartRequested);
    }
    
    // === Wave Handling ===
    
    private onWaveStarted(wave: WaveData): void {
        console.log(`[WaveManager] Wave ${wave.waveNumber} started: ${wave.announcement}`);
        this.startWave(wave);
    }
    
    private startWave(wave: WaveData): void {
        this._waveInProgress = true;
        this._enemiesSpawned = 0;
        this._enemiesKilledOrEscaped = 0;
        
        // Hitung total enemy di wave ini
        this._enemiesTotal = wave.spawns.reduce((sum, group) => sum + group.count, 0);
        
        console.log(`[WaveManager] Spawning ${this._enemiesTotal} enemies`);
        
        // Schedule spawn untuk setiap group
        wave.spawns.forEach(group => {
            this.scheduleSpawnGroup(group);
        });
    }
    
    private scheduleSpawnGroup(group: SpawnGroup): void {
        for (let i = 0; i < group.count; i++) {
            const delay = group.startDelay + i * group.intervalSeconds;
            
            this.scheduleOnce(() => {
                this.spawnEnemy(group.enemyType);
            }, delay);
        }
    }
    
    private spawnEnemy(enemyType: string): void {
        const gameManager = GameManager.getInstance();
        const enemyData = gameManager.getEnemyData(enemyType);
        
        if (!enemyData) {
            console.error(`[WaveManager] No data for enemy type: ${enemyType}`);
            return;
        }
        
        const waypoints = this.pathManager.getWaypoints();
        if (waypoints.length === 0) {
            console.error('[WaveManager] No waypoints available!');
            return;
        }
        
        // Get from pool (bukan instantiate baru!)
        const enemyNode = this.enemyPool.spawn();
        if (!enemyNode) return;
        
        const enemy = enemyNode.getComponent(Enemy);
        if (!enemy) {
            console.error('[WaveManager] Enemy component missing!');
            return;
        }
        
        // Set callback supaya saat enemy "destroyed" → balikin ke pool
        enemy.onDespawn = (node: Node) => {
            this.onEnemyDespawned(enemy, node);
        };
        
        // Initialize
        enemy.initialize(enemyType, enemyData, waypoints);
        this._activeEnemies.add(enemy);
        this._enemiesSpawned++;
    }
    
    private onEnemyDespawned(enemy: Enemy, node: Node): void {
        this._activeEnemies.delete(enemy);
        this.enemyPool.despawn(node);
        this._enemiesKilledOrEscaped++;
        
        // Check apakah wave selesai
        this.checkWaveComplete();
    }
    
    private checkWaveComplete(): void {
        if (!this._waveInProgress) return;
        
        const allSpawned = this._enemiesSpawned >= this._enemiesTotal;
        const allCleared = this._enemiesKilledOrEscaped >= this._enemiesTotal;
        
        if (allSpawned && allCleared) {
            this._waveInProgress = false;
            console.log('[WaveManager] Wave complete!');
            GameManager.getInstance().onWaveCompleted();
        }
    }
	
	private onRestartRequested = (): void => {
		// Cancel scheduled spawn yang masih pending
		this.unscheduleAllCallbacks();
		
		// Reset state
		this._activeEnemies.clear();
		this._waveInProgress = false;
		this._enemiesSpawned = 0;
		this._enemiesTotal = 0;
		this._enemiesKilledOrEscaped = 0;
		
		console.log('[WaveManager] Reset for restart');
	}
    
    // === Public Getters ===
    
    public isWaveInProgress(): boolean {
        return this._waveInProgress;
    }
    
    public getActiveEnemyCount(): number {
        return this._activeEnemies.size;
    }
}