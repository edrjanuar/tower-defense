import { _decorator, Component, Node } from 'cc';
import { EventBus } from './EventBus';
import { GameEvents } from './GameEvents';
import { EnemyRegistry } from '../Enemy/EnemyRegistry';
import { GridManager } from '../Grid/GridManager';

const { ccclass, property } = _decorator;

@ccclass('SceneCleaner')
export class SceneCleaner extends Component {
    
    @property({ type: Node, tooltip: 'Container untuk active enemy' })
    public enemyContainer: Node = null;
    
    @property({ type: Node, tooltip: 'Container untuk active bullet' })
    public bulletContainer: Node = null;
    
    @property({ type: Node, tooltip: 'Container untuk placed tower' })
    public towerContainer: Node = null;
    
    @property({ type: GridManager })
    public gridManager: GridManager = null;
    
    onLoad() {
        EventBus.on(GameEvents.GAME_RESTART_REQUESTED, this.cleanScene, this);
    }
    
    onDestroy() {
        EventBus.off(GameEvents.GAME_RESTART_REQUESTED, this.cleanScene);
    }
    
    private cleanScene = (): void => {
        console.log('[SceneCleaner] Cleaning scene for restart...');
        
        // 1. Clear enemy registry
        EnemyRegistry.clear();
        
        // 2. Hide semua active enemy (pool akan reuse)
        if (this.enemyContainer) {
            this.enemyContainer.children.forEach(node => {
                node.active = false;
            });
        }
        
        // 3. Hide semua active bullet
        if (this.bulletContainer) {
            this.bulletContainer.children.forEach(node => {
                node.active = false;
            });
        }
        
        // 4. Destroy semua tower yang udah di-place (towers gak pakai pool)
        if (this.towerContainer) {
            const children = [...this.towerContainer.children]; // copy array
            children.forEach(node => {
                node.destroy();
            });
        }
        
        // 5. Clear tower references di setiap tile
        if (this.gridManager) {
            const allTiles = this.gridManager.getAllTiles();
            allTiles.forEach(tile => {
                tile.removeTower();
            });
        }
        
        console.log('[SceneCleaner] Scene cleaned');
    }
}