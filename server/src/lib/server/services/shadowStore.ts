import { promises as fs } from "fs";
import path from "path";
import { config } from "../config";

interface DeviceShadow {
  catagory?: string;
  music?: string;
  vol?: string;
  [key: string]: unknown;
}

interface ShadowData {
  [deviceId: string]: DeviceShadow;
}

class ShadowStore {
  private data: ShadowData = {};
  private filePath: string;

  constructor() {
    this.filePath = config.shadowFilePath;
  }

  async load(): Promise<void> {
    try {
      const content = await fs.readFile(this.filePath, "utf-8");
      this.data = JSON.parse(content);
      console.log("[ShadowStore] Loaded from file");
    } catch (err: any) {
      if (err.code === "ENOENT") {
        this.data = {};
        console.log("[ShadowStore] No file found, starting empty");
        // Create directory if it doesn't exist
        const dir = path.dirname(this.filePath);
        await fs.mkdir(dir, { recursive: true });
        await this.save();
      } else {
        console.error("[ShadowStore] Load error:", err);
        this.data = {};
      }
    }
  }

  private async save(): Promise<void> {
    try {
      await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (err) {
      console.error("[ShadowStore] Save error:", err);
    }
  }

  async getAll(): Promise<ShadowData> {
    return { ...this.data };
  }

  async get(deviceId: string): Promise<DeviceShadow | null> {
    return this.data[deviceId] || null;
  }

  async updateAll(data: ShadowData): Promise<void> {
    this.data = { ...data };
    await this.save();
  }

  async update(deviceId: string, deviceData: DeviceShadow): Promise<void> {
    this.data[deviceId] = { ...this.data[deviceId], ...deviceData };
    await this.save();
  }

  async delete(deviceId: string): Promise<void> {
    delete this.data[deviceId];
    await this.save();
  }
}

export const shadowStore = new ShadowStore();
