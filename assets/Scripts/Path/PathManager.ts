import { _decorator, Component, Vec3, Vec2, Color, Graphics, UITransform, Node } from 'cc';
import { GridManager } from '../Grid/GridManager';
import { Tile } from '../Grid/Tile';
import { TileType } from '../Grid/TileType';
import { Waypoint } from './Waypoint';

const { ccclass, property } = _decorator;

@ccclass('PathManager')
export class PathManager extends Component {
    
    @property({ type: GridManager, tooltip: 'Reference ke GridManager' })
    public gridManager: GridManager = null;
    
    @property({ tooltip: 'Show path debug line di editor' })
    public debugDrawPath: boolean = true;
    
    private _waypoints: Waypoint[] = [];
    private _debugGraphics: Graphics = null;
    
    // === Lifecycle ===
    
    start() {
        // start() jalan setelah onLoad() semua node, jadi GridManager udah ready
        this.generatePath();
        
        if (this.debugDrawPath) {
            this.drawDebugPath();
        }
    }
    
    // === Path Generation ===
    
    private generatePath(): void {
        if (!this.gridManager) {
            console.error('[PathManager] GridManager not assigned!');
            return;
        }
        
        const spawnTile = this.gridManager.getSpawnTile();
        const goalTile = this.gridManager.getGoalTile();
        
        if (!spawnTile) {
            console.error('[PathManager] No SPAWN tile found in grid!');
            return;
        }
        
        if (!goalTile) {
            console.warn('[PathManager] No GOAL tile found. Using last path tile as goal.');
        }
        
        // Traversal dari SPAWN, ikuti PATH tiles sampai GOAL atau dead-end
        this._waypoints = this.traversePath(spawnTile, goalTile);
        
        console.log(`[PathManager] Generated path with ${this._waypoints.length} waypoints`);
        this._waypoints.forEach((wp, i) => {
            console.log(`  WP${i}: grid(${wp.gridCol}, ${wp.gridRow}) world(${wp.position.x.toFixed(0)}, ${wp.position.y.toFixed(0)})`);
        });
    }
    
    /**
     * Traverse path dari spawn, ikuti tile PATH/GOAL, hindari kembali ke tile sebelumnya.
     */
    private traversePath(startTile: Tile, goalTile: Tile | null): Waypoint[] {
        const waypoints: Waypoint[] = [];
        const visited = new Set<string>();
        
        let currentTile: Tile = startTile;
        let previousTile: Tile = null;
        
        while (currentTile) {
            // Add current ke waypoints
            const worldPos = this.gridManager.gridToWorld(currentTile.gridCol, currentTile.gridRow);
            waypoints.push(new Waypoint(worldPos, currentTile.gridCol, currentTile.gridRow));
            
            visited.add(this.tileKey(currentTile));
            
            // Kalau udah sampai goal, stop
            if (goalTile && currentTile === goalTile) {
                break;
            }
            
            // Cari next tile (PATH atau GOAL) yang belum di-visit
            const nextTile = this.findNextPathTile(currentTile, visited);
            
            if (!nextTile) {
                // Dead end — treat current as goal
                console.log(`[PathManager] Path ended at (${currentTile.gridCol}, ${currentTile.gridRow})`);
                break;
            }
            
            previousTile = currentTile;
            currentTile = nextTile;
        }
        
        return waypoints;
    }
    
    /**
     * Cari neighbor tile (4-directional) yang tipenya PATH atau GOAL dan belum di-visit.
     */
    private findNextPathTile(currentTile: Tile, visited: Set<string>): Tile | null {
        const directions = [
            { col: 0, row: 1 },   // Up
            { col: 1, row: 0 },   // Right
            { col: 0, row: -1 },  // Down
            { col: -1, row: 0 },  // Left
        ];
        
        for (const dir of directions) {
            const nextCol = currentTile.gridCol + dir.col;
            const nextRow = currentTile.gridRow + dir.row;
            
            const neighborTile = this.gridManager.getTile(nextCol, nextRow);
            if (!neighborTile) continue;
            
            const key = this.tileKey(neighborTile);
            if (visited.has(key)) continue;
            
            if (neighborTile.getType() === TileType.PATH || 
                neighborTile.getType() === TileType.GOAL) {
                return neighborTile;
            }
        }
        
        return null;
    }
    
    private tileKey(tile: Tile): string {
        return `${tile.gridCol},${tile.gridRow}`;
    }
    
    // === Public API ===
    
    public getWaypoints(): Waypoint[] {
        return this._waypoints;
    }
    
    public getStartWaypoint(): Waypoint | null {
        return this._waypoints.length > 0 ? this._waypoints[0] : null;
    }
    
    public getEndWaypoint(): Waypoint | null {
        return this._waypoints.length > 0 ? this._waypoints[this._waypoints.length - 1] : null;
    }
    
    public getWaypointCount(): number {
        return this._waypoints.length;
    }
    
    public getWaypointAt(index: number): Waypoint | null {
        if (index < 0 || index >= this._waypoints.length) return null;
        return this._waypoints[index];
    }
    
    // === Debug Visualization ===
    
    private drawDebugPath(): void {
        // Bikin node baru buat graphics
        const debugNode = new Node('PathDebug');
        debugNode.setParent(this.node);
        
        const uiTransform = debugNode.addComponent(UITransform);
        uiTransform.setContentSize(2000, 2000);  // Cukup besar buat cover seluruh grid
        
        this._debugGraphics = debugNode.addComponent(Graphics);
        this._debugGraphics.lineWidth = 4;
        this._debugGraphics.strokeColor = new Color(255, 255, 0, 200); // Kuning
        this._debugGraphics.fillColor = new Color(255, 100, 100, 200); // Merah muda
        
        if (this._waypoints.length < 2) {
            console.warn('[PathManager] Not enough waypoints to draw path');
            return;
        }
        
        // Draw line dari WP[0] → WP[1] → WP[2] → ... → WP[n]
        this._debugGraphics.moveTo(this._waypoints[0].position.x, this._waypoints[0].position.y);
        for (let i = 1; i < this._waypoints.length; i++) {
            this._debugGraphics.lineTo(this._waypoints[i].position.x, this._waypoints[i].position.y);
        }
        this._debugGraphics.stroke();
        
        // Draw circle di setiap waypoint
        for (let i = 0; i < this._waypoints.length; i++) {
            const wp = this._waypoints[i];
            this._debugGraphics.circle(wp.position.x, wp.position.y, 8);
            this._debugGraphics.fill();
        }
    }
}