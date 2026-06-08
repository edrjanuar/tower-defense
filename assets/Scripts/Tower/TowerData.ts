// TowerData.ts
export interface TowerLevel {
    level: number;
    cost: number;
    damage: number;
    range: number;
    fireRate: number;
    bulletSpeed: number;
}

export interface TowerData {
    id: string;
    displayName: string;
    description: string;
    spritePath: string;
    bulletPrefab: string;
    targetingMode: 'nearest' | 'strongest' | 'first' | 'last';
    damageType: 'physical' | 'explosive' | 'magic';
    aoeRadius?: number;
    slowAmount?: number;
    slowDuration?: number;
    levels: TowerLevel[];
}