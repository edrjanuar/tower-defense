import { _decorator, Component, Sprite, Vec3, Color, Node, EventTouch, UITransform } from 'cc';
import { TileType } from './TileType';
import { EventBus } from '../Core/EventBus';
import { GameEvents } from '../Core/GameEvents';

const { ccclass, property } = _decorator;

@ccclass('Tile')
export class Tile extends Component {
    
    @property
    public gridCol: number = 0;
    
    @property
    public gridRow: number = 0;
    
    @property({ type: Sprite })
    public sprite: Sprite = null;
    
    private _tileType: TileType = TileType.BUILDABLE;
    private _occupiedByTower: Node = null;
    
    // === Initialization ===
    
    public initialize(col: number, row: number, type: TileType): void {
        this.gridCol = col;
        this.gridRow = row;
        this._tileType = type;
        this.updateVisual();
		
		// === BARU: Setup click listener ===
		this.setupClickListener();
    }
	
	private setupClickListener(): void {
		// Pastiin UITransform ada (buat hit detection)
		if (!this.getComponent(UITransform)) {
			this.addComponent(UITransform);
		}
		
		// Listen tap pada tile ini
		this.node.on(Node.EventType.TOUCH_END, this.onTileClicked, this);
	}
    
    // === Getters ===
    
    public getType(): TileType {
        return this._tileType;
    }
    
    public isBuildable(): boolean {
        return this._tileType === TileType.BUILDABLE && this._occupiedByTower === null;
    }
    
    public isPath(): boolean {
        return this._tileType === TileType.PATH;
    }
    
    public isOccupied(): boolean {
        return this._occupiedByTower !== null;
    }
    
    public getOccupiedTower(): Node {
        return this._occupiedByTower;
    }
    
    // === Tower Placement ===
    
    public setTower(tower: Node): boolean {
        if (!this.isBuildable()) {
            console.warn(`[Tile] Cannot place tower at (${this.gridCol}, ${this.gridRow}) — not buildable`);
            return false;
        }
        this._occupiedByTower = tower;
        return true;
    }
    
    public removeTower(): Node {
        const tower = this._occupiedByTower;
        this._occupiedByTower = null;
        return tower;
    }
    
    // === Visual ===
    
    private updateVisual(): void {
        if (!this.sprite) {
            // Fallback: cari Sprite di node sendiri
            this.sprite = this.getComponent(Sprite);
            if (!this.sprite) return;
        }
        
        // Sementara pakai color, nanti diganti texture asli
        switch (this._tileType) {
            case TileType.BUILDABLE:
                this.sprite.color = new Color(120, 180, 80, 255); // Hijau
                break;
            case TileType.PATH:
                this.sprite.color = new Color(180, 140, 90, 255); // Coklat
                break;
            case TileType.BLOCKED:
                this.sprite.color = new Color(80, 80, 80, 255); // Abu
                break;
            case TileType.SPAWN:
                this.sprite.color = new Color(220, 80, 80, 255); // Merah
                break;
            case TileType.GOAL:
                this.sprite.color = new Color(80, 80, 220, 255); // Biru
                break;
        }
    }
    
    // === Hover Effect (untuk feedback visual saat hover) ===
    
    public setHighlight(highlight: boolean, validPlacement: boolean = true): void {
        if (!this.sprite) return;
        
        if (highlight) {
            const color = validPlacement 
                ? new Color(255, 255, 100, 200)  // Kuning = bisa place
                : new Color(255, 80, 80, 200);    // Merah = nggak bisa
            this.sprite.color = color;
        } else {
            this.updateVisual();
        }
    }
	
	private onTileClicked(event: EventTouch): void {
		EventBus.emit(GameEvents.TILE_CLICKED, this);
	}
	
	onDestroy() {
		this.node.off(Node.EventType.TOUCH_END, this.onTileClicked);
	}
}