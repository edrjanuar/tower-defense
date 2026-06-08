import { _decorator, Component, Prefab, Node, instantiate } from 'cc';
import { GameManager } from '../Core/GameManager';
import { PathManager } from '../Path/PathManager';
import { Enemy } from './Enemy';

const { ccclass, property } = _decorator;

@ccclass('EnemyTester')
export class EnemyTester extends Component {
    
    @property({ type: Prefab, tooltip: 'Enemy prefab' })
    public enemyPrefab: Prefab = null;
    
    @property({ type: Node, tooltip: 'Parent untuk spawn enemy' })
    public enemyContainer: Node = null;
    
    @property({ type: PathManager })
    public pathManager: PathManager = null;
    
    @property({ tooltip: 'Type enemy yang spawn: grunt, fast, atau tank' })
    public testEnemyType: string = 'grunt';
    
    @property({ tooltip: 'Delay sebelum spawn (detik)' })
    public spawnDelay: number = 1.0;
    
    start() {
        // Wait sebentar buat pastiin semua manager siap
        this.scheduleOnce(() => {
            this.spawnTestEnemy();
        }, this.spawnDelay);
    }
    
    private spawnTestEnemy(): void {
        if (!this.enemyPrefab) {
            console.error('[EnemyTester] Enemy prefab not assigned!');
            return;
        }
        if (!this.enemyContainer) {
            console.error('[EnemyTester] Enemy container not assigned!');
            return;
        }
        if (!this.pathManager) {
            console.error('[EnemyTester] PathManager not assigned!');
            return;
        }
        
        const waypoints = this.pathManager.getWaypoints();
        if (waypoints.length === 0) {
            console.error('[EnemyTester] No waypoints available!');
            return;
        }
        
        const gameManager = GameManager.getInstance();
        const enemyData = gameManager.getEnemyData(this.testEnemyType);
        if (!enemyData) {
            console.error(`[EnemyTester] No data for enemy type: ${this.testEnemyType}`);
            return;
        }
        
        // Instantiate
        const enemyNode = instantiate(this.enemyPrefab);
        enemyNode.setParent(this.enemyContainer);
        
        const enemy = enemyNode.getComponent(Enemy);
        if (!enemy) {
            console.error('[EnemyTester] Enemy component missing on prefab!');
            return;
        }
        
        enemy.initialize(this.testEnemyType, enemyData, waypoints);
        
        console.log(`[EnemyTester] Spawned ${this.testEnemyType} with HP ${enemyData.hp}, speed ${enemyData.speed}`);
    }
}