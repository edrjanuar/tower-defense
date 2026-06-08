import { _decorator, Component, Node, Prefab, instantiate, Vec3, Vec2, UITransform } from 'cc';
import { Tile } from './Tile';
import { TileType } from './TileType';

const { ccclass, property } = _decorator;

@ccclass('GridManager')
export class GridManager extends Component {
    
    // === Editor Properties ===
    
    @property({ tooltip: 'Lebar grid dalam jumlah tile' })
    public gridWidth: number = 10;
    
    @property({ tooltip: 'Tinggi grid dalam jumlah tile' })
    public gridHeight: number = 6;
    
    @property({ tooltip: 'Ukuran tile dalam pixel' })
    public tileSize: number = 80;
    
    @property({ type: Prefab, tooltip: 'Prefab tile yang akan di-instantiate' })
    public tilePrefab: Prefab = null;
    
    @property({ type: Node, tooltip: 'Parent node untuk semua tiles' })
    public tileContainer: Node = null;
    
    // === Internal State ===
    
    private _tiles: Tile[][] = []; // [col][row]
    
    // === Layout Definition ===
    // 0 = BUILDABLE, 1 = PATH, 2 = BLOCKED, 3 = SPAWN, 4 = GOAL
    // Note: array ini dibaca top-to-bottom, jadi row 0 = top
    private readonly _layoutData: number[][] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [3, 1, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 4, 0, 0, 0, 0, 0, 0, 0, 0],
        // Row terakhir akan tergenerate sesuai gridHeight
    ];
    
    // === Lifecycle ===
    
    onLoad() {
        this.generateGrid();
    }
    
    // === Grid Generation ===
    
    private generateGrid(): void {
        if (!this.tilePrefab) {
            console.error('[GridManager] tilePrefab not assigned!');
            return;
        }
        if (!this.tileContainer) {
            console.error('[GridManager] tileContainer not assigned!');
            return;
        }
        
        // Initialize 2D array
        this._tiles = [];
        for (let col = 0; col < this.gridWidth; col++) {
            this._tiles[col] = [];
        }
        
        // Generate tiles
        for (let row = 0; row < this.gridHeight; row++) {
            for (let col = 0; col < this.gridWidth; col++) {
                const tileType = this.getTileTypeFromLayout(col, row);
                this.createTile(col, row, tileType);
            }
        }
        
        console.log(`[GridManager] Generated ${this.gridWidth}x${this.gridHeight} grid (${this.gridWidth * this.gridHeight} tiles)`);
    }
    
    private getTileTypeFromLayout(col: number, row: number): TileType {
        // Convert row index karena layout array dibaca top-to-bottom
        // tapi grid coordinate kita bottom-to-top
        const layoutRow = this.gridHeight - 1 - row;
        
        // Safety check
        if (layoutRow >= this._layoutData.length || layoutRow < 0) {
            return TileType.BUILDABLE;
        }
        if (col >= this._layoutData[layoutRow].length || col < 0) {
            return TileType.BUILDABLE;
        }
        
        const typeNumber = this._layoutData[layoutRow][col];
        switch (typeNumber) {
            case 0: return TileType.BUILDABLE;
            case 1: return TileType.PATH;
            case 2: return TileType.BLOCKED;
            case 3: return TileType.SPAWN;
            case 4: return TileType.GOAL;
            default: return TileType.BUILDABLE;
        }
    }
    
    private createTile(col: number, row: number, type: TileType): void {
        const tileNode = instantiate(this.tilePrefab);
        tileNode.setParent(this.tileContainer);
        
        // Set posisi world
        const worldPos = this.gridToWorld(col, row);
        tileNode.setPosition(worldPos);
        
        // Setup UITransform size sesuai tileSize
        const uiTransform = tileNode.getComponent(UITransform);
        if (uiTransform) {
            uiTransform.setContentSize(this.tileSize, this.tileSize);
        }
        
        // Get & initialize Tile component
        const tile = tileNode.getComponent(Tile);
        if (!tile) {
            console.error(`[GridManager] Tile prefab missing Tile component!`);
            return;
        }
        
        tile.initialize(col, row, type);
        tileNode.name = `Tile_${col}_${row}_${type}`;
        
        // Store reference
        this._tiles[col][row] = tile;
    }
    
    // === Coordinate Conversion ===
    
    /**
     * Convert grid coordinate ke world position (center of tile).
     */
    public gridToWorld(col: number, row: number): Vec3 {
        const worldX = (col - this.gridWidth / 2 + 0.5) * this.tileSize;
        const worldY = (row - this.gridHeight / 2 + 0.5) * this.tileSize;
        return new Vec3(worldX, worldY, 0);
    }
    
    /**
     * Convert world position ke grid coordinate.
     * Return null kalau di luar grid.
     */
    public worldToGrid(worldX: number, worldY: number): Vec2 | null {
        const col = Math.floor((worldX + (this.gridWidth * this.tileSize) / 2) / this.tileSize);
        const row = Math.floor((worldY + (this.gridHeight * this.tileSize) / 2) / this.tileSize);
        
        if (!this.isValidGridPos(col, row)) {
            return null;
        }
        return new Vec2(col, row);
    }
    
    // === Tile Access ===
    
    public getTile(col: number, row: number): Tile | null {
        if (!this.isValidGridPos(col, row)) return null;
        return this._tiles[col][row];
    }
    
    public getTileAtWorldPos(worldX: number, worldY: number): Tile | null {
        const gridPos = this.worldToGrid(worldX, worldY);
        if (!gridPos) return null;
        return this.getTile(gridPos.x, gridPos.y);
    }
    
    public isValidGridPos(col: number, row: number): boolean {
        return col >= 0 && col < this.gridWidth && row >= 0 && row < this.gridHeight;
    }
    
    // === Query Methods ===
    
    public getAllTiles(): Tile[] {
        const result: Tile[] = [];
        for (let col = 0; col < this.gridWidth; col++) {
            for (let row = 0; row < this.gridHeight; row++) {
                if (this._tiles[col][row]) {
                    result.push(this._tiles[col][row]);
                }
            }
        }
        return result;
    }
    
    public getTilesByType(type: TileType): Tile[] {
        return this.getAllTiles().filter(tile => tile.getType() === type);
    }
    
    public getSpawnTile(): Tile | null {
        const spawns = this.getTilesByType(TileType.SPAWN);
        return spawns.length > 0 ? spawns[0] : null;
    }
    
    public getGoalTile(): Tile | null {
        const goals = this.getTilesByType(TileType.GOAL);
        return goals.length > 0 ? goals[0] : null;
    }
}