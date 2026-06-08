// EnemyData.ts
export interface EnemyData {
    id: string;
    displayName: string;
    hp: number;
    speed: number;
    reward: number;
    damageToBase: number;
    spritePath: string;
    scale: number;
    armorType: 'normal' | 'light' | 'heavy';
}

export interface EnemyConfig {
    enemies: { [key: string]: EnemyData };
}