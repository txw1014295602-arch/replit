import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { generateCompleteVideo } from "./replit_integrations/video/workflow";
import fs from "fs";
import path from "path";
import express from "express";

// Ensure generated directories exist
const GENERATED_IMAGES_DIR = path.join(process.cwd(), "client/public/generated_images");
const GENERATED_VIDEOS_DIR = path.join(process.cwd(), "client/public/generated_videos");

if (!fs.existsSync(GENERATED_IMAGES_DIR)) {
  fs.mkdirSync(GENERATED_IMAGES_DIR, { recursive: true });
}
if (!fs.existsSync(GENERATED_VIDEOS_DIR)) {
  fs.mkdirSync(GENERATED_VIDEOS_DIR, { recursive: true });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register integration routes
  registerChatRoutes(app);
  registerImageRoutes(app);

  // Serve generated media files
  app.use("/generated_images", express.static(GENERATED_IMAGES_DIR));
  app.use("/generated_videos", express.static(GENERATED_VIDEOS_DIR));

  app.get(api.projects.list.path, async (req, res) => {
    const projects = await storage.listProjects();
    res.json(projects);
  });

  app.get(api.projects.get.path, async (req, res) => {
    const project = await storage.getProject(Number(req.params.id));
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    res.json(project);
  });

  app.post(api.projects.create.path, async (req, res) => {
    try {
      const input = api.projects.create.input.parse(req.body);
      const project = await storage.createProject(input);

      // Start background video generation
      const duration = input.duration || 300; // Default 5 minutes
      generateCompleteVideo(project.id, input.topic, duration).catch(err => {
        console.error("Background video generation failed:", err);
        storage.updateProjectStatus(project.id, "error");
      });

      res.status(201).json(project);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  return httpServer;
}
