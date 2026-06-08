import { _decorator, Component, Label, Node, tween, Vec3, UIOpacity } from 'cc';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';
import { WaveData } from '../Wave/WaveData';

const { ccclass, property } = _decorator;

@ccclass('WaveAnnouncer')
export class WaveAnnouncer extends Component {
    
    @property({ type: Label, tooltip: 'Label untuk wave announcement text' })
    public announcementLabel: Label = null;
    
    @property({ type: UIOpacity, tooltip: 'UIOpacity untuk fade in/out' })
    public opacity: UIOpacity = null;
    
    onLoad() {
        EventBus.on(GameEvents.WAVE_STARTED, this.onWaveStarted, this);
        
        // Hide by default
        if (this.opacity) {
            this.opacity.opacity = 0;
        }
    }
    
    onDestroy() {
        EventBus.off(GameEvents.WAVE_STARTED, this.onWaveStarted);
    }
    
    private onWaveStarted = (wave: WaveData): void => {
        this.showAnnouncement(wave.announcement);
    }
    
    private showAnnouncement(text: string): void {
        if (!this.announcementLabel || !this.opacity) return;
        
        this.announcementLabel.string = text;
        
        // Animation: fade in, scale punch, hold, fade out
        this.opacity.opacity = 0;
        this.node.setScale(0.5, 0.5, 1);
        
        // Fade in + scale up
        tween(this.opacity)
            .to(0.3, { opacity: 255 })
            .delay(2.0)  // Hold 2 detik
            .to(0.5, { opacity: 0 })
            .start();
        
        tween(this.node)
            .to(0.3, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'backOut' })
            .to(0.2, { scale: new Vec3(1, 1, 1) })
            .start();
    }
}