export class GameEvents {
    // State events
    public static readonly GAME_STATE_CHANGED = 'game-state-changed';
    public static readonly GAME_STARTED = 'game-started';
    public static readonly GAME_WIN = 'game-win';
    public static readonly GAME_LOSE = 'game-lose';
    
    // Economy events
    public static readonly GOLD_CHANGED = 'gold-changed';
    public static readonly LIVES_CHANGED = 'lives-changed';
    
    // Wave events
    public static readonly WAVE_STARTED = 'wave-started';
    public static readonly WAVE_COMPLETED = 'wave-completed';
    public static readonly ALL_WAVES_COMPLETED = 'all-waves-completed';
    
    // Combat events
    public static readonly ENEMY_KILLED = 'enemy-killed';
    public static readonly ENEMY_REACHED_BASE = 'enemy-reached-base';
    public static readonly TOWER_PLACED = 'tower-placed';
    public static readonly TOWER_UPGRADED = 'tower-upgraded';
	
	// Placement events
	public static readonly TOWER_PLACEMENT_STARTED = 'tower-placement-started';
	public static readonly TOWER_PLACEMENT_CANCELLED = 'tower-placement-cancelled';
	public static readonly TOWER_PLACEMENT_COMPLETED = 'tower-placement-completed';
	
	public static readonly TILE_CLICKED = 'tile-clicked';
	
	public static readonly GAME_RESTART_REQUESTED = 'game-restart-requested';
}