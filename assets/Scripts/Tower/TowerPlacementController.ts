import { _decorator, Component, Node, Prefab, instantiate, Vec3 } from 'cc';
import { GridManager } from '../Grid/GridManager';
import { Tile } from '../Grid/Tile';
import { TileType } from '../Grid/TileType';
import { BulletPool } from '../Pooling/BulletPool';
import { TowerBase } from './TowerBase';
import { GameManager } from '../Core/GameManager';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';

const { ccclass, property } = _decorator;

@ccclass('TowerPlacementController')
export class TowerPlacementController extends Component {
    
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
    
    private _selectedTowerType: string = null;
    private _isPlacementActive: boolean = false;
    private _highlightedTiles: Tile[] = [];
    
    onLoad() {
        EventBus.on(GameEvents.TOWER_PLACEMENT_STARTED, this.onPlacementStarted, this);
        EventBus.on(GameEvents.TILE_CLICKED, this.onTileClicked, this);
    }
    
    onDestroy() {
        EventBus.off(GameEvents.TOWER_PLACEMENT_STARTED, this.onPlacementStarted);
        EventBus.off(GameEvents.TILE_CLICKED, this.onTileClicked);
    }
    
    // === Placement Start ===
    
    private onPlacementStarted = (towerType: string): void => {
        const gameManager = GameManager.getInstance();
        const towerData = gameManager.getTowerData(towerType);
        if (!towerData) return;
        
        const cost = towerData.levels[0].cost;
        if (!gameManager.canAfford(cost)) {
            console.log(`[TowerPlacement] Cannot afford ${towerType} (need ${cost})`);
            EventBus.emit(GameEvents.TOWER_PLACEMENT_CANCELLED);
            return;
        }
        
        this._selectedTowerType = towerType;
        this._isPlacementActive = true;
        this.highlightBuildableTiles();
        console.log(`[TowerPlacement] Placement mode: ${towerType}`);
    }
    
    private highlightBuildableTiles(): void {
        const buildableTiles = this.gridManager.getTilesByType(TileType.BUILDABLE);
        for (const tile of buildableTiles) {
            if (!tile.isOccupied()) {
                tile.setHighlight(true, true);
                this._highlightedTiles.push(tile);
            }
        }
    }
    
    private clearHighlights(): void {
        for (const tile of this._highlightedTiles) {
            tile.setHighlight(false);
        }
        this._highlightedTiles = [];
    }
    
    // === Tile Click Handler ===
    
    private onTileClicked = (tile: Tile): void => {
        if (!this._isPlacementActive) return;
        if (!tile) return;
        
        console.log(`[TowerPlacement] Tile clicked: grid(${tile.gridCol}, ${tile.gridRow}), type: ${tile.getType()}, buildable: ${tile.isBuildable()}`);
        
        if (!tile.isBuildable()) {
            console.log('[TowerPlacement] Tile not buildable → CANCEL');
            this.cancelPlacement();
            return;
        }
        
        this.placeTower(tile);
    }
    
    // === Place Tower ===
    
    private placeTower(tile: Tile): void {
        const gameManager = GameManager.getInstance();
        const towerData = gameManager.getTowerData(this._selectedTowerType);
        const cost = towerData.levels[0].cost;
        
        if (!gameManager.spendGold(cost)) {
            console.log('[TowerPlacement] Not enough gold');
            this.cancelPlacement();
            return;
        }
        
        const prefab = this.getPrefabForType(this._selectedTowerType);
        if (!prefab) {
            this.cancelPlacement();
            return;
        }
        
        const towerNode = instantiate(prefab);
        towerNode.setParent(this.towerContainer);
        
        const worldPos = this.gridManager.gridToWorld(tile.gridCol, tile.gridRow);
        towerNode.setPosition(worldPos);
        
        const tower = towerNode.getComponent(TowerBase);
        if (!tower) {
            console.error('[TowerPlacement] TowerBase component missing!');
            return;
        }
        tower.initialize(this._selectedTowerType, towerData, this.bulletPool);
        
        tile.setTower(towerNode);
        
        EventBus.emit(GameEvents.TOWER_PLACED, {
            towerType: this._selectedTowerType,
            col: tile.gridCol,
            row: tile.gridRow
        });
        
        console.log(`[TowerPlacement] Placed ${this._selectedTowerType} at (${tile.gridCol}, ${tile.gridRow})`);
        
        this.cancelPlacement();
    }
    
    private getPrefabForType(towerType: string): Prefab {
        switch (towerType) {
            case 'arrow': return this.towerArrowPrefab;
            case 'cannon': return this.towerCannonPrefab;
            case 'slow': return this.towerSlowPrefab;
            default: return null;
        }
    }
    
    // === Cancel ===
    
    private cancelPlacement(): void {
        this._selectedTowerType = null;
        this._isPlacementActive = false;
        this.clearHighlights();
        EventBus.emit(GameEvents.TOWER_PLACEMENT_CANCELLED);
    }
}