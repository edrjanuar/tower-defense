import { _decorator, Component, Prefab, Node, instantiate, Vec3 } from 'cc';
import { GameManager } from '../Core/GameManager';
import { GridManager } from '../Grid/GridManager';
import { BulletPool } from '../Pooling/BulletPool';
import { TowerBase } from './TowerBase';

const { ccclass, property } = _decorator;

@ccclass('TowerTester')
export class TowerTester extends Component {
    
    @property({ type: Prefab })
    public towerArrowPrefab: Prefab = null;
    
    @property({ type: Prefab })
    public towerCannonPrefab: Prefab = null;
    
    @property({ type: Prefab })
    public towerSlowPrefab: Prefab = null;
    
    @property({ type: Node })
    public towerContainer: Node = null;
    
    @property({ type: GridManager })
    public gridManager: GridManager = null;
    
    @property({ type: BulletPool })
    public bulletPool: BulletPool = null;
    
    start() {
        // Wait sebentar buat configs loaded
        this.scheduleOnce(() => {
            this.placeTestTowers();
        }, 1.5);
    }
    
    private placeTestTowers(): void {
        // Place 4 tower di posisi strategic
        // (col, row) dari grid 10x6 layout
        this.placeTower('arrow',  2, 3, this.towerArrowPrefab);   // Dekat path bagian atas
        this.placeTower('cannon', 6, 3, this.towerCannonPrefab);  // Tengah
        this.placeTower('slow',   4, 2, this.towerSlowPrefab);    // Dekat tengah bawah
        this.placeTower('arrow',  2, 0, this.towerArrowPrefab);   // Dekat goal
    }
    
    private placeTower(type: string, col: number, row: number, prefab: Prefab): void {
        const tile = this.gridManager.getTile(col, row);
        if (!tile) {
            console.warn(`[TowerTester] No tile at (${col}, ${row})`);
            return;
        }
        if (!tile.isBuildable()) {
            console.warn(`[TowerTester] Tile (${col}, ${row}) not buildable`);
            return;
        }
        
        const towerData = GameManager.getInstance().getTowerData(type);
        if (!towerData) {
            console.error(`[TowerTester] No data for tower type: ${type}`);
            return;
        }
        
        // Instantiate
        const towerNode = instantiate(prefab);
        towerNode.setParent(this.towerContainer);
        
        // Set posisi
        const worldPos = this.gridManager.gridToWorld(col, row);
        towerNode.setPosition(worldPos);
        
        // Initialize
        const tower = towerNode.getComponent(TowerBase);
        if (!tower) {
            console.error('[TowerTester] TowerBase component missing on prefab!');
            return;
        }
        tower.initialize(type, towerData, this.bulletPool);
        
        // Register ke tile
        tile.setTower(towerNode);
        
        console.log(`[TowerTester] Placed ${type} tower at (${col}, ${row})`);
    }
}