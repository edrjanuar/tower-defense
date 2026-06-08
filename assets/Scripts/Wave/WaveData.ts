// WaveData.ts
export interface SpawnGroup {
    enemyType: string;
    count: number;
    intervalSeconds: number;
    startDelay: number;
}

export interface WaveData {
    waveNumber: number;
    announcement: string;
    rewardOnComplete: number;
    timeBeforeNextWave: number;
    spawns: SpawnGroup[];
}

export interface WaveConfig {
    startingGold: number;
    startingLives: number;
    waves: WaveData[];
}