import { _decorator, Component, Vec3 } from 'cc';
import { Waypoint } from '../Path/Waypoint';

const { ccclass, property } = _decorator;

@ccclass('EnemyMovement')
export class EnemyMovement extends Component {
    
    private _waypoints: Waypoint[] = [];
    private _currentWaypointIndex: number = 0;
    private _baseSpeed: number = 60;
    private _currentSpeed: number = 60;
    private _isMoving: boolean = false;
    private _hasReachedGoal: boolean = false;
    
    // Slow debuff
    private _slowMultiplier: number = 1.0;
    private _slowEndTime: number = 0;
    
    // Threshold buat anggap sampai di waypoint (in pixels)
    private readonly ARRIVAL_THRESHOLD: number = 2.0;
    
    // === Callbacks ===
    public onReachGoal: () => void = null;
    
    // === Initialization ===
    
    public initialize(waypoints: Waypoint[], speed: number): void {
        this._waypoints = waypoints;
        this._baseSpeed = speed;
        this._currentSpeed = speed;
        this._currentWaypointIndex = 0;
        this._hasReachedGoal = false;
        this._isMoving = true;
        this._slowMultiplier = 1.0;
        
        // Set posisi awal ke waypoint pertama
        if (this._waypoints.length > 0) {
            this.node.setPosition(this._waypoints[0].position);
            // Lanjut ke waypoint berikutnya (skip waypoint 0 karena udah di sana)
            this._currentWaypointIndex = 1;
        }
    }
    
    public stopMoving(): void {
        this._isMoving = false;
    }
    
    public resumeMoving(): void {
        this._isMoving = true;
    }
    
    // === Update Loop ===
    
    update(deltaTime: number) {
        if (!this._isMoving || this._hasReachedGoal) return;
        if (this._waypoints.length === 0) return;
        if (this._currentWaypointIndex >= this._waypoints.length) return;
        
        // Check slow debuff expiry
        this.updateSlowEffect();
        
        // Move toward current target waypoint
        this.moveTowardCurrentWaypoint(deltaTime);
    }
    
    private moveTowardCurrentWaypoint(deltaTime: number): void {
        const targetWp = this._waypoints[this._currentWaypointIndex];
        const currentPos = this.node.position;
        const targetPos = targetWp.position;
        
        // Calculate direction & distance
        const direction = new Vec3(
            targetPos.x - currentPos.x,
            targetPos.y - currentPos.y,
            0
        );
        const distance = direction.length();
        
        // Sudah sampai di waypoint?
        if (distance <= this.ARRIVAL_THRESHOLD) {
            this.onWaypointReached();
            return;
        }
        
        // Normalize direction
        direction.normalize();
        
        // Move dengan speed
        const moveDistance = this._currentSpeed * deltaTime;
        
        // Cegah overshoot (kalau frame lag, jangan lewatin waypoint)
        const actualMove = Math.min(moveDistance, distance);
        
        const newPos = new Vec3(
            currentPos.x + direction.x * actualMove,
            currentPos.y + direction.y * actualMove,
            currentPos.z
        );
        
        this.node.setPosition(newPos);
    }
    
    private onWaypointReached(): void {
        this._currentWaypointIndex++;
        
        if (this._currentWaypointIndex >= this._waypoints.length) {
            this._hasReachedGoal = true;
            this._isMoving = false;
            
            if (this.onReachGoal) {
                this.onReachGoal();
            }
        }
    }
    
    // === Slow Effect ===
    
    public applySlow(multiplier: number, duration: number): void {
        this._slowMultiplier = Math.min(this._slowMultiplier, multiplier);
        this._slowEndTime = Date.now() + duration * 1000;
        this._currentSpeed = this._baseSpeed * this._slowMultiplier;
    }
    
    private updateSlowEffect(): void {
        if (this._slowMultiplier < 1.0 && Date.now() >= this._slowEndTime) {
            this._slowMultiplier = 1.0;
            this._currentSpeed = this._baseSpeed;
        }
    }
    
    // === Getters ===
    
    public getCurrentWaypointIndex(): number {
        return this._currentWaypointIndex;
    }
    
    public getProgressToGoal(): number {
        if (this._waypoints.length === 0) return 0;
        return this._currentWaypointIndex / this._waypoints.length;
    }
    
    public hasReachedGoal(): boolean {
        return this._hasReachedGoal;
    }
}