export enum EnemyState {
    IDLE = 'IDLE',                  // Belum spawn / inactive
    WALKING = 'WALKING',            // Normal jalan
    SLOWED = 'SLOWED',              // Kena slow debuff
    DYING = 'DYING',                // Animasi mati, masih ada di scene
    REACHED_GOAL = 'REACHED_GOAL'   // Sampai goal, damage base
}