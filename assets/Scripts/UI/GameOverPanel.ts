import { _decorator, Component, Label, Button, Node, Sprite, Color, UIOpacity, tween, Vec3 } from 'cc';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';
import { GameManager } from '../Core/GameManager';

const { ccclass, property } = _decorator;

@ccclass('GameOverPanel')
export class GameOverPanel extends Component {
    
    @property({ type: Node, tooltip: 'Root panel node (yang akan show/hide)' })
    public panelRoot: Node = null;
    
    @property({ type: Sprite, tooltip: 'Background sprite untuk warna result' })
    public backgroundSprite: Sprite = null;
    
    @property({ type: Label, tooltip: 'Label judul (VICTORY / DEFEAT)' })
    public titleLabel: Label = null;
    
    @property({ type: Label, tooltip: 'Label subtitle (descriptive text)' })
    public subtitleLabel: Label = null;
    
    @property({ type: Button, tooltip: 'Tombol restart' })
    public restartButton: Button = null;
    
    @property({ type: UIOpacity, tooltip: 'UIOpacity untuk fade in animation' })
    public opacity: UIOpacity = null;
    
    onLoad() {
        EventBus.on(GameEvents.GAME_WIN, this.onGameWin, this);
        EventBus.on(GameEvents.GAME_LOSE, this.onGameLose, this);
        
        if (this.restartButton) {
            this.restartButton.node.on(Button.EventType.CLICK, this.onRestartClicked, this);
        }
        
        // Hide by default
        this.hide();
    }
    
    onDestroy() {
        EventBus.off(GameEvents.GAME_WIN, this.onGameWin);
        EventBus.off(GameEvents.GAME_LOSE, this.onGameLose);
    }
    
    // === Event Handlers ===
    
    private onGameWin = (): void => {
        console.log('[GameOverPanel] Game WIN');
        this.show(true);
    }
    
    private onGameLose = (): void => {
        console.log('[GameOverPanel] Game LOSE');
        this.show(false);
    }
    
    // === Show / Hide ===
    
    private show(isWin: boolean): void {
        if (!this.panelRoot) return;
        
        this.panelRoot.active = true;
        
        // Set content sesuai win/lose
        if (isWin) {
            this.setupWinContent();
        } else {
            this.setupLoseContent();
        }
        
        // Fade in animation
        if (this.opacity) {
            this.opacity.opacity = 0;
            tween(this.opacity)
                .to(0.4, { opacity: 255 })
                .start();
        }
        
        // Panel scale-in animation
        this.panelRoot.setScale(0.5, 0.5, 1);
        tween(this.panelRoot)
            .to(0.4, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
            .start();
    }
    
    private hide(): void {
        if (this.panelRoot) {
            this.panelRoot.active = false;
        }
    }
    
    private setupWinContent(): void {
        if (this.titleLabel) {
            this.titleLabel.string = '🏆 VICTORY!';
            this.titleLabel.color = new Color(255, 220, 100, 255); // Gold
        }
        if (this.subtitleLabel) {
            const gm = GameManager.getInstance();
            this.subtitleLabel.string = `You survived all ${gm.getTotalWaves()} waves!\nGold remaining: ${gm.getGold()}`;
        }
        if (this.backgroundSprite) {
            this.backgroundSprite.color = new Color(40, 80, 40, 230); // Dark green
        }
    }
    
    private setupLoseContent(): void {
        if (this.titleLabel) {
            this.titleLabel.string = '💀 DEFEAT';
            this.titleLabel.color = new Color(255, 100, 100, 255); // Red
        }
        if (this.subtitleLabel) {
            const gm = GameManager.getInstance();
            this.subtitleLabel.string = `Your base was overrun.\nReached wave: ${gm.getCurrentWaveNumber()} / ${gm.getTotalWaves()}`;
        }
        if (this.backgroundSprite) {
            this.backgroundSprite.color = new Color(80, 30, 30, 230); // Dark red
        }
    }
    
    // === Restart ===
    
    private onRestartClicked(): void {
        console.log('[GameOverPanel] Restart clicked');
        this.hide();
        EventBus.emit(GameEvents.GAME_RESTART_REQUESTED);
    }
}