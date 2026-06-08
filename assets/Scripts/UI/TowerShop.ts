import { _decorator, Component, Button, Label, Node } from 'cc';
import { GameManager } from '../Core/GameManager';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';

const { ccclass, property } = _decorator;

@ccclass('TowerShop')
export class TowerShop extends Component {
    
    @property({ type: Button })
    public arrowButton: Button = null;
    
    @property({ type: Button })
    public cannonButton: Button = null;
    
    @property({ type: Button })
    public slowButton: Button = null;
    
    @property({ type: Label })
    public arrowCostLabel: Label = null;
    
    @property({ type: Label })
    public cannonCostLabel: Label = null;
    
    @property({ type: Label })
    public slowCostLabel: Label = null;
    
    start() {
        // Wait dulu sampai configs loaded
        this.scheduleOnce(() => {
            this.setupButtons();
            this.updateCostLabels();
        }, 0.5);
        
        EventBus.on(GameEvents.GOLD_CHANGED, this.onGoldChanged, this);
    }
    
    onDestroy() {
        EventBus.off(GameEvents.GOLD_CHANGED, this.onGoldChanged);
    }
    
    private setupButtons(): void {
        if (this.arrowButton) {
            this.arrowButton.node.on(Button.EventType.CLICK, () => this.onSelectTower('arrow'), this);
        }
        if (this.cannonButton) {
            this.cannonButton.node.on(Button.EventType.CLICK, () => this.onSelectTower('cannon'), this);
        }
        if (this.slowButton) {
            this.slowButton.node.on(Button.EventType.CLICK, () => this.onSelectTower('slow'), this);
        }
    }
    
    private onSelectTower(towerType: string): void {
        console.log(`[TowerShop] Selected: ${towerType}`);
        EventBus.emit(GameEvents.TOWER_PLACEMENT_STARTED, towerType);
    }
    
    private updateCostLabels(): void {
        const gm = GameManager.getInstance();
        
        const arrowData = gm.getTowerData('arrow');
        const cannonData = gm.getTowerData('cannon');
        const slowData = gm.getTowerData('slow');
        
        if (this.arrowCostLabel && arrowData) {
            this.arrowCostLabel.string = `${arrowData.levels[0].cost}g`;
        }
        if (this.cannonCostLabel && cannonData) {
            this.cannonCostLabel.string = `${cannonData.levels[0].cost}g`;
        }
        if (this.slowCostLabel && slowData) {
            this.slowCostLabel.string = `${slowData.levels[0].cost}g`;
        }
        
        this.updateButtonStates();
    }
    
    private onGoldChanged = (newGold: number): void => {
        this.updateButtonStates();
    }
    
    private updateButtonStates(): void {
        const gm = GameManager.getInstance();
        const currentGold = gm.getGold();
        
        // Disable button kalau gold nggak cukup
        if (this.arrowButton) {
            const cost = gm.getTowerData('arrow')?.levels[0].cost ?? 0;
            this.arrowButton.interactable = currentGold >= cost;
        }
        if (this.cannonButton) {
            const cost = gm.getTowerData('cannon')?.levels[0].cost ?? 0;
            this.cannonButton.interactable = currentGold >= cost;
        }
        if (this.slowButton) {
            const cost = gm.getTowerData('slow')?.levels[0].cost ?? 0;
            this.slowButton.interactable = currentGold >= cost;
        }
    }
}