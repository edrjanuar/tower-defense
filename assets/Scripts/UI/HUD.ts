import { _decorator, Component, Label, tween, Color, Vec3 } from 'cc';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';
import { GameManager } from '../Core/GameManager';
import { WaveData } from '../Wave/WaveData';

const { ccclass, property } = _decorator;

@ccclass('HUD')
export class HUD extends Component {
    
    @property({ type: Label, tooltip: 'Label untuk menampilkan gold' })
    public goldLabel: Label = null;
    
    @property({ type: Label, tooltip: 'Label untuk menampilkan lives' })
    public livesLabel: Label = null;
    
    @property({ type: Label, tooltip: 'Label untuk menampilkan wave counter' })
    public waveLabel: Label = null;
    
    onLoad() {
        // Subscribe ke events
        EventBus.on(GameEvents.GOLD_CHANGED, this.onGoldChanged, this);
        EventBus.on(GameEvents.LIVES_CHANGED, this.onLivesChanged, this);
        EventBus.on(GameEvents.WAVE_STARTED, this.onWaveStarted, this);
    }
    
    start() {
        // Initial value setup setelah config loaded
        this.scheduleOnce(() => {
            this.updateAllValues();
        }, 0.3);
    }
    
    onDestroy() {
        EventBus.off(GameEvents.GOLD_CHANGED, this.onGoldChanged);
        EventBus.off(GameEvents.LIVES_CHANGED, this.onLivesChanged);
        EventBus.off(GameEvents.WAVE_STARTED, this.onWaveStarted);
    }
    
    private updateAllValues(): void {
        const gm = GameManager.getInstance();
        this.setGold(gm.getGold());
        this.setLives(gm.getLives());
        this.setWave(gm.getCurrentWaveNumber(), gm.getTotalWaves());
    }
    
    // === Event Handlers ===
    
    private onGoldChanged = (newGold: number): void => {
        this.setGold(newGold);
        this.pulseLabel(this.goldLabel, new Color(255, 220, 100, 255)); // Kuning emas
    }
    
    private onLivesChanged = (newLives: number): void => {
        this.setLives(newLives);
        // Pulse merah kalau lives berkurang
        this.pulseLabel(this.livesLabel, new Color(255, 80, 80, 255));
    }
    
    private onWaveStarted = (wave: WaveData): void => {
        const gm = GameManager.getInstance();
        this.setWave(gm.getCurrentWaveNumber(), gm.getTotalWaves());
        this.pulseLabel(this.waveLabel, new Color(100, 200, 255, 255)); // Cyan
    }
    
    // === Setters ===
    
    private setGold(value: number): void {
        if (this.goldLabel) {
            this.goldLabel.string = `💰 ${value}`;
        }
    }
    
    private setLives(value: number): void {
        if (this.livesLabel) {
            this.livesLabel.string = `❤️ ${value}`;
        }
    }
    
    private setWave(current: number, total: number): void {
        if (this.waveLabel) {
            this.waveLabel.string = `Wave: ${current} / ${total}`;
        }
    }
    
    // === Visual Feedback ===
    
    private pulseLabel(label: Label, flashColor: Color): void {
        if (!label) return;
        
        const originalColor = new Color(255, 255, 255, 255);
        
        // Flash to color, then back. Plus scale punch.
        label.color = flashColor;
        tween(label.node)
            .to(0.1, { scale: new Vec3(1.3, 1.3, 1) })
            .to(0.15, { scale: new Vec3(1, 1, 1) })
            .start();
        
        this.scheduleOnce(() => {
            if (label && label.isValid) {
                label.color = originalColor;
            }
        }, 0.25);
    }
}