export enum TileType {
    BUILDABLE = 'BUILDABLE',   // Player bisa place tower di sini
    PATH = 'PATH',             // Enemy lewat sini, tower nggak bisa di-place
    BLOCKED = 'BLOCKED',       // Decoration/obstacle, nggak ada yang bisa pakai
    SPAWN = 'SPAWN',           // Titik spawn enemy
    GOAL = 'GOAL'              // Titik goal enemy (crystal/base)
}