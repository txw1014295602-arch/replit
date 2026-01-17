import { db } from "./db";
import { projects, scenes, hotspots, systemSettings, type InsertProject, type InsertScene } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  createProject(project: InsertProject): Promise<typeof projects.$inferSelect>;
  getProject(id: number): Promise<(typeof projects.$inferSelect & { scenes: typeof scenes.$inferSelect[] }) | undefined>;
  listProjects(): Promise<(typeof projects.$inferSelect)[]>;
  updateProjectStatus(id: number, status: string, script?: any): Promise<void>;
  updateProject(id: number, data: Partial<typeof projects.$inferInsert>): Promise<void>;
  addScene(scene: InsertScene): Promise<typeof scenes.$inferSelect>;
  updateScene(id: number, data: Partial<typeof scenes.$inferInsert>): Promise<void>;
  createHotspot(hotspot: any): Promise<any>;
  listHotspots(): Promise<any[]>;
  getSettings(): Promise<any[]>;
  updateSetting(key: string, value: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async createProject(insertProject: InsertProject) {
    const [project] = await db.insert(projects).values(insertProject).returning();
    return project;
  }

  async getProject(id: number) {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    if (!project) return undefined;
    
    const projectScenes = await db.select().from(scenes).where(eq(scenes.projectId, id)).orderBy(scenes.order);
    return { ...project, scenes: projectScenes };
  }

  async listProjects() {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async updateProjectStatus(id: number, status: string, script?: any) {
    await db.update(projects).set({ status, script }).where(eq(projects.id, id));
  }

  async updateProject(id: number, data: Partial<typeof projects.$inferInsert>) {
    await db.update(projects).set(data).where(eq(projects.id, id));
  }

  async addScene(scene: InsertScene) {
    const [newScene] = await db.insert(scenes).values(scene).returning();
    return newScene;
  }

  async updateScene(id: number, data: Partial<typeof scenes.$inferInsert>) {
    await db.update(scenes).set(data).where(eq(scenes.id, id));
  }

  async createHotspot(hotspot: any) {
    const [inserted] = await db.insert(hotspots).values(hotspot).returning();
    return inserted;
  }

  async listHotspots() {
    return db.select().from(hotspots).orderBy(desc(hotspots.createdAt));
  }

  async getSettings() {
    return await db.select().from(systemSettings);
  }

  async updateSetting(key: string, value: string) {
    await db.insert(systemSettings)
      .values({ key, value })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value }
      });
  }
}

export const storage = new DatabaseStorage();
