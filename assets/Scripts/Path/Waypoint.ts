import { Vec3 } from 'cc';

/**
 * Single waypoint in path. Just a data class.
 */
export class Waypoint {
    public position: Vec3;
    public gridCol: number;
    public gridRow: number;
    
    constructor(position: Vec3, col: number, row: number) {
        this.position = position;
        this.gridCol = col;
        this.gridRow = row;
    }
}