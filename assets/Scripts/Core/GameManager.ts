import { _decorator, Component } from 'cc';
import { Singleton } from '../Utils/Singleton';
import { JsonLoader } from '../Utils/JsonLoader';
import { EventBus } from './EventBus';
import { GameEvents } from './GameEvents';
import { GameState } from './GameState';
import { WaveConfig } from '../Wave/WaveData';
import { EnemyConfig, EnemyData } from '../Enemy/EnemyData';
import { TowerData } from '../Tower/TowerData';

const { ccclass, property } = _decorator;

@ccclass('GameManager')
export class GameManager extends Singleton<GameManager> {
    
    // === Game State ===
    private _currentState: GameState = GameState.MENU;
    
    // === Player Stats ===
    private _gold: number = 0;
    private _lives: number = 0;
    private _currentWaveIndex: number = -1;
    
    // === Configs ===
    private _waveConfig: WaveConfig = null;
    private _enemyConfig: EnemyConfig = null;
    private _towerConfigs: { [key: string]: TowerData } = null;
    
    // === Lifecycle ===
    
    onLoad() {
        this.registerInstance();
        this.loadAllConfigs();
		
		// === BARU: Subscribe ke event ===
		EventBus.on(GameEvents.ENEMY_KILLED, this.onEnemyKilled, this);
		EventBus.on(GameEvents.ENEMY_REACHED_BASE, this.onEnemyReachedBase, this);
		EventBus.on(GameEvents.GAME_RESTART_REQUESTED, this.onRestartRequested, this);
    }
    
    onDestroy() {
		EventBus.off(GameEvents.ENEMY_KILLED, this.onEnemyKilled);
		EventBus.off(GameEvents.ENEMY_REACHED_BASE, this.onEnemyReachedBase);
		EventBus.off(GameEvents.GAME_RESTART_REQUESTED, this.onRestartRequested);
        this.unregisterInstance();
        EventBus.clear();
    }
    
    // === Config Loading ===
    
    private async loadAllConfigs(): Promise<void> {
        try {
            this._waveConfig = await JsonLoader.loadConfig<WaveConfig>('waves');
            this._enemyConfig = await JsonLoader.loadConfig<EnemyConfig>('enemies');
            
            const towerData = await JsonLoader.loadConfig<{ towers: { [key: string]: TowerData } }>('towers');
            this._towerConfigs = towerData.towers;
            
            console.log('[GameManager] All configs loaded successfully');
            this.initializeGameStats();
			
			// === TEMPORARY: Auto-start game setelah configs loaded ===
			this.scheduleOnce(() => {
				this.startGame();
			}, 2.0); // Delay 2 detik biar lo sempat liat scene
			// === END TEMPORARY ===
		
        } catch (error) {
            console.error('[GameManager] Failed to load configs:', error);
        }
    }
    
    private initializeGameStats(): void {
        this._gold = this._waveConfig.startingGold;
        this._lives = this._waveConfig.startingLives;
        this._currentWaveIndex = -1;
        
        EventBus.emit(GameEvents.GOLD_CHANGED, this._gold);
        EventBus.emit(GameEvents.LIVES_CHANGED, this._lives);
    }
    
    // === State Machine ===
    
    public getCurrentState(): GameState {
        return this._currentState;
    }
    
    public changeState(newState: GameState): void {
        if (this._currentState === newState) return;
        
        const oldState = this._currentState;
        console.log(`[GameManager] State: ${oldState} → ${newState}`);
        
        this.onStateExit(oldState);
        this._currentState = newState;
        this.onStateEnter(newState);
        
        EventBus.emit(GameEvents.GAME_STATE_CHANGED, newState, oldState);
    }
    
    private onStateEnter(state: GameState): void {
        switch (state) {
            case GameState.MENU:
                // Reset UI, show menu
                break;
                
            case GameState.PLAYING:
                EventBus.emit(GameEvents.GAME_STARTED);
                break;
                
            case GameState.WAVE_BREAK:
                // Pause enemy spawning, allow building
                break;
                
            case GameState.WIN:
                EventBus.emit(GameEvents.GAME_WIN);
                break;
                
            case GameState.LOSE:
                EventBus.emit(GameEvents.GAME_LOSE);
                break;
        }
    }
    
    private onStateExit(state: GameState): void {
        // Cleanup logic per state, kalau ada
    }
    
    // === Game Flow ===
    
    public startGame(): void {
        if (this._currentState !== GameState.MENU) {
            console.warn('[GameManager] Cannot start game, not in MENU state');
            return;
        }
        
        this.initializeGameStats();
        this.changeState(GameState.PLAYING);
        this.startNextWave();
    }
    
    public startNextWave(): void {
        this._currentWaveIndex++;
        
        if (this._currentWaveIndex >= this._waveConfig.waves.length) {
            this.changeState(GameState.WIN);
            EventBus.emit(GameEvents.ALL_WAVES_COMPLETED);
            return;
        }
        
        const wave = this._waveConfig.waves[this._currentWaveIndex];
        this.changeState(GameState.PLAYING);
        EventBus.emit(GameEvents.WAVE_STARTED, wave);
    }
    
    public onWaveCompleted(): void {
        const wave = this.getCurrentWave();
        if (!wave) return;
        
        this.addGold(wave.rewardOnComplete);
        EventBus.emit(GameEvents.WAVE_COMPLETED, wave);
        
        // Kalau bukan wave terakhir, masuk WAVE_BREAK
        if (this._currentWaveIndex < this._waveConfig.waves.length - 1) {
            this.changeState(GameState.WAVE_BREAK);
            
			// === BARU: Auto-start next wave setelah timeBeforeNextWave ===
			const breakDuration = wave.timeBeforeNextWave ?? 15;
			console.log(`[GameManager] Wave break: ${breakDuration}s until next wave`);
			
			this.scheduleOnce(() => {
				this.startNextWave();
			}, breakDuration);
			// === END BARU ===
			
        } else {
            this.changeState(GameState.WIN);
            EventBus.emit(GameEvents.ALL_WAVES_COMPLETED);
        }
    }
    
    public restartGame(): void {
		console.log('[GameManager] Restarting game...');
		
		// Cancel semua scheduled callback (auto-start wave next, dll)
		this.unscheduleAllCallbacks();
		
		this.changeState(GameState.MENU);
		this.initializeGameStats();
		EventBus.emit(GameEvents.GAME_RESTART_REQUESTED);
		
		this.scheduleOnce(() => {
			this.startGame();
		}, 0.5);
	}
    
    // === Economy ===
    
    public getGold(): number {
        return this._gold;
    }
    
    public addGold(amount: number): void {
        this._gold += amount;
        EventBus.emit(GameEvents.GOLD_CHANGED, this._gold);
    }
    
    public spendGold(amount: number): boolean {
        if (this._gold < amount) return false;
        this._gold -= amount;
        EventBus.emit(GameEvents.GOLD_CHANGED, this._gold);
        return true;
    }
    
    public canAfford(amount: number): boolean {
        return this._gold >= amount;
    }
    
    // === Lives ===
    
    public getLives(): number {
        return this._lives;
    }
    
    public loseLives(amount: number): void {
        this._lives -= amount;
        if (this._lives < 0) this._lives = 0;
        
        EventBus.emit(GameEvents.LIVES_CHANGED, this._lives);
        
        if (this._lives <= 0) {
            this.changeState(GameState.LOSE);
        }
    }
    
    // === Config Getters ===
    
    public getCurrentWave() {
        if (this._currentWaveIndex < 0 || this._currentWaveIndex >= this._waveConfig.waves.length) {
            return null;
        }
        return this._waveConfig.waves[this._currentWaveIndex];
    }
    
    public getCurrentWaveNumber(): number {
        return this._currentWaveIndex + 1;
    }
    
    public getTotalWaves(): number {
        return this._waveConfig?.waves.length ?? 0;
    }
    
    public getEnemyData(enemyType: string): EnemyData {
        return this._enemyConfig?.enemies[enemyType];
    }
    
    public getTowerData(towerType: string): TowerData {
        return this._towerConfigs?.[towerType];
    }
    
    public getAllTowerTypes(): string[] {
        return this._towerConfigs ? Object.keys(this._towerConfigs) : [];
    }
	
	// === Event Handlers ===
	
	private onEnemyKilled = (data: { enemyType: string, reward: number, position: any }): void => {
		this.addGold(data.reward);
		console.log(`[GameManager] Enemy ${data.enemyType} killed, +${data.reward} gold`);
	}
	
	private onEnemyReachedBase = (data: { enemyType: string, damage: number }): void => {
		this.loseLives(data.damage);
		console.log(`[GameManager] Enemy ${data.enemyType} reached base, -${data.damage} lives`);
	}
	
	private onRestartRequested = (): void => {
		// Cuma respond kalau dari GameOverPanel (game lagi WIN/LOSE state)
		if (this._currentState === GameState.WIN || this._currentState === GameState.LOSE) {
			this.restartGame();
		}
	}
}