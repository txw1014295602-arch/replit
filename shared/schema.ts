import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Export chat models from integration
export * from "./models/chat";

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  topic: text("topic").notNull(),
  status: text("status").notNull().default("pending"), // pending, generating, completed, error
  script: jsonb("script").$type<any>(), // Store the raw script JSON
  videoUrl: text("video_url"), // URL for the final stitched video
  duration: integer("duration"), // total duration in seconds
  createdAt: timestamp("created_at").defaultNow(),
});

export const scenes = pgTable("scenes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"), // For short dynamic video clips per scene
  caption: text("caption").notNull(),
  order: integer("order").notNull(),
  duration: integer("duration").default(5), // duration per scene in seconds
});

export const projectsRelations = relations(projects, ({ many }) => ({
  scenes: many(scenes),
}));

export const scenesRelations = relations(scenes, ({ one }) => ({
  project: one(projects, {
    fields: [scenes.projectId],
    references: [projects.id],
  }),
}));

export const insertProjectSchema = createInsertSchema(projects).pick({
  topic: true,
  duration: true,
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Scene = typeof scenes.$inferSelect;
export type InsertScene = typeof scenes.$inferInsert;
