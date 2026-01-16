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

const GENERATED_DIR = path.join(process.cwd(), "client/public/generated_images");
if (!fs.existsSync(GENERATED_DIR)) {
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  registerChatRoutes(app);
  registerImageRoutes(app);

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
      
      generateLongVideoContent(project.id, input.topic, input.duration || 60).catch(err => {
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

async function generateLongVideoContent(projectId: number, topic: string, totalDuration: number) {
  try {
    await storage.updateProjectStatus(projectId, "generating_script");

    const sceneCount = Math.max(5, Math.floor(totalDuration / 10)); // ~10 seconds per scene
    
    const prompt = `
      Create a long documentary-style video script about "${topic}".
      The total duration should be around ${totalDuration} seconds.
      Return a JSON object with a "scenes" array.
      Each scene should have:
      - "caption": A descriptive narrative text (20-40 words).
      - "image_prompt": A highly detailed cinematic description for an image generator (e.g., "Photorealistic, 8k, cinematic lighting...")
      - "duration": number (duration in seconds for this scene, roughly 10-15s)
      - "order": number
      Generate exactly ${sceneCount} scenes.
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        { role: "system", content: "You are a professional documentary filmmaker. Output valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const script = JSON.parse(completion.choices[0].message.content || "{}");
    
    if (!script.scenes || !Array.isArray(script.scenes)) {
      throw new Error("Invalid script format");
    }

    await storage.updateProjectStatus(projectId, "generating_visuals", script);

    for (const scene of script.scenes) {
      try {
        const imageBuffer = await generateImageBuffer(scene.image_prompt, "1024x1024");
        const filename = `project_${projectId}_scene_${scene.order}_${Date.now()}.png`;
        const filepath = path.join(GENERATED_DIR, filename);
        
        fs.writeFileSync(filepath, imageBuffer);
        
        await storage.addScene({
          projectId,
          imageUrl: `/generated_images/${filename}`,
          caption: scene.caption,
          order: scene.order,
          duration: scene.duration || 10
        });
      } catch (imgErr) {
        console.error(`Failed to generate scene ${scene.order}:`, imgErr);
      }
    }

    await storage.updateProjectStatus(projectId, "completed");

  } catch (error) {
    console.error("Generation failed:", error);
    await storage.updateProjectStatus(projectId, "error");
  }
}
