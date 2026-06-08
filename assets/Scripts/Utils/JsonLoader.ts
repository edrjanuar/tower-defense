import { resources, JsonAsset } from 'cc';

export class JsonLoader {
    
    /**
     * Load JSON config dari folder resources/Configs/
     * @param fileName Nama file tanpa extension (mis: 'waves', 'towers', 'enemies')
     * @returns Promise yang resolve dengan parsed JSON object
     */
    public static loadConfig<T>(fileName: string): Promise<T> {
        return new Promise((resolve, reject) => {
            const path = `Configs/${fileName}`;
            
            resources.load(path, JsonAsset, (err, asset) => {
                if (err) {
                    console.error(`[JsonLoader] Failed to load ${path}:`, err);
                    reject(err);
                    return;
                }
                
                if (!asset || !asset.json) {
                    const errMsg = `[JsonLoader] Asset is null or has no JSON: ${path}`;
                    console.error(errMsg);
                    reject(new Error(errMsg));
                    return;
                }
                
                resolve(asset.json as T);
            });
        });
    }
    
    /**
     * Load multiple configs secara paralel
     * @param fileNames Array nama file
     * @returns Promise yang resolve dengan array hasil
     */
    public static loadMultiple<T>(fileNames: string[]): Promise<T[]> {
        const promises = fileNames.map(name => this.loadConfig<T>(name));
        return Promise.all(promises);
    }
}