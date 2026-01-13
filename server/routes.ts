import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { openai, generateImageBuffer } from "./replit_integrations/image/client";
import fs from "fs";
import path from "path";
import express from "express";

// Ensure generated images directory exists
const GENERATED_DIR = path.join(process.cwd(), "client/public/generated_images");
if (!fs.existsSync(GENERATED_DIR)) {
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register integration routes
  registerChatRoutes(app);
  registerImageRoutes(app);

  // Serve generated images
  // In development, Vite serves public folder. In production/express, we might need this? 
  // But putting it in client/public means Vite sees it. 
  // However, dynamically added files might not be picked up immediately by Vite dev server without refresh.
  // Let's add an express static route just in case.
  app.use("/generated_images", express.static(GENERATED_DIR));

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
      
      // Start background generation
      generateVideoContent(project.id, input.topic).catch(err => {
        console.error("Background generation failed:", err);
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

async function generateVideoContent(projectId: number, topic: string) {
  try {
    await storage.updateProjectStatus(projectId, "generating_script");

    // 1. Generate Script
    const prompt = `
      Create a short video script about "${topic}".
      Return a JSON object with a "scenes" array.
      Each scene should have:
      - "caption": A short text to display (max 10 words).
      - "image_prompt": A detailed description for an image generator (DALL-E) to visualize this scene.
      - "order": number (1, 2, 3...)
      Generate exactly 3-5 scenes.
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        { role: "system", content: "You are a creative video director. Output valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const scriptContent = completion.choices[0].message.content;
    const script = JSON.parse(scriptContent || "{}");
    
    if (!script.scenes || !Array.isArray(script.scenes)) {
      throw new Error("Invalid script format");
    }

    await storage.updateProjectStatus(projectId, "generating_images", script);

    // 2. Generate Images
    for (const scene of script.scenes) {
      try {
        const imageBuffer = await generateImageBuffer(scene.image_prompt, "1024x1024");
        const filename = `project_${projectId}_scene_${scene.order}_${Date.now()}.png`;
        const filepath = path.join(GENERATED_DIR, filename);
        
        fs.writeFileSync(filepath, imageBuffer);
        
        await storage.addScene({
          projectId,
          imageUrl: `/generated_images/${filename}`, // Use the relative path served by Express/Vite
          caption: scene.caption,
          order: scene.order
        });
      } catch (imgErr) {
        console.error(`Failed to generate image for scene ${scene.order}:`, imgErr);
        // Continue with other scenes? Or fail? Let's continue.
      }
    }

    await storage.updateProjectStatus(projectId, "completed");

  } catch (error) {
    console.error("Generation workflow failed:", error);
    await storage.updateProjectStatus(projectId, "error");
  }
}
