import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Export chat models from integration
export * from "./models/chat";

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  topic: text("topic").notNull(),
  status: text("status").notNull().default("pending"), // pending, generating_script, generating_videos, concatenating, completed, error
  script: jsonb("script").$type<any>(), // Store the raw script JSON
  videoUrl: text("video_url"), // Final concatenated video URL
  duration: integer("duration"), // Desired video duration in seconds
  projectType: text("project_type").default("manual"), // manual, hot_topic, text_to_video, video_slice
  sourceVideoUrl: text("source_video_url"), // For video slicing: original video URL
  hotTopicData: jsonb("hot_topic_data").$type<any>(), // For hot topic projects: store topic data
  createdAt: timestamp("created_at").defaultNow(),
});

export const scenes = pgTable("scenes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  videoUrl: text("video_url"), // URL to the video segment
  imageUrl: text("image_url"), // Keep for backward compatibility
  caption: text("caption").notNull(),
  order: integer("order").notNull(),
  videoJobId: text("video_job_id"), // OpenAI video job ID for tracking
  status: text("status").default("pending"), // pending, generating, completed, error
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
}).extend({
  duration: z.number().min(60).max(600).default(300), // 1-10 minutes, default 5 minutes
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Scene = typeof scenes.$inferSelect;
export type InsertScene = typeof scenes.$inferInsert;
