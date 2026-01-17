/**
 * API 路由注册模块
 *
 * 功能：
 * 1. 注册所有 API 端点
 * 2. 配置静态文件服务
 * 3. 处理项目的 CRUD 操作
 */

import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { registerChatRoutes } from "./replit_integrations/chat";
import { fetchHotTopics } from "./replit_integrations/hotspot_crawler";
import { generateCompleteVideo } from "./replit_integrations/video/workflow";
import fs from "fs";
import path from "path";
import express from "express";

// 生成的媒体文件存储目录
const GENERATED_IMAGES_DIR = path.join(process.cwd(), "client/public/generated_images");
const GENERATED_VIDEOS_DIR = path.join(process.cwd(), "client/public/generated_videos");

// 确保目录存在，如果不存在则创建
if (!fs.existsSync(GENERATED_IMAGES_DIR)) {
  fs.mkdirSync(GENERATED_IMAGES_DIR, { recursive: true });
}
if (!fs.existsSync(GENERATED_VIDEOS_DIR)) {
  fs.mkdirSync(GENERATED_VIDEOS_DIR, { recursive: true });
}

/**
 * 注册所有路由
 *
 * @param httpServer - HTTP 服务器实例
 * @param app - Express 应用实例
 * @returns HTTP 服务器实例
 */
export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // 注册集成功能的路由（聊天、图像生成）
  registerChatRoutes(app);
  // registerImageRoutes(app); // 已移除，改用统一的 registerRoutes 处理

  // 配置静态文件服务：允许前端访问生成的媒体文件
  app.use("/generated_images", express.static(GENERATED_IMAGES_DIR));
  app.use("/generated_videos", express.static(GENERATED_VIDEOS_DIR));

  // API: GET /api/projects - 获取所有项目列表
  app.get(api.projects.list.path, async (req, res) => {
    const projects = await storage.listProjects();
    res.json(projects);
  });

  // API: GET /api/projects/:id - 获取单个项目详情（包含场景）
  app.get(api.projects.get.path, async (req, res) => {
    const project = await storage.getProject(Number(req.params.id));
    if (!project) {
      return res.status(404).json({ message: "项目未找到" });
    }
    res.json(project);
  });

  // API: POST /api/projects - 创建新项目
  // 输入：{ topic: string, duration?: number }
  // 输出：项目对象（立即返回，视频生成在后台进行）
  app.post(api.projects.create.path, async (req, res) => {
    try {
      // 验证输入数据（使用 Zod Schema）
      const input = api.projects.create.input.parse(req.body);

      // 创建项目记录（状态：pending）
      const project = await storage.createProject(input);

      // 启动后台视频生成任务（不阻塞响应）
      const duration = input.duration || 300; // 默认 5 分钟 = 300 秒
      generateCompleteVideo(project.id, input.topic, duration).catch(err => {
        console.error("后台视频生成失败:", err);
        storage.updateProjectStatus(project.id, "error");
      });

      // 立即返回项目信息（201 Created）
      res.status(201).json(project);
    } catch (err) {
      // 处理验证错误
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // API: GET /api/hot-topics - 获取热点话题列表
  app.get("/api/hot-topics", async (req, res) => {
    try {
      const { getAllHotTopics } = await import("./replit_integrations/crawler/hotTopics");
      const sources = req.query.sources ? String(req.query.sources).split(",") : undefined;
      const topics = await getAllHotTopics(sources);
      res.json(topics);
    } catch (error) {
      console.error("获取热点话题失败:", error);
      res.status(500).json({ message: "获取热点话题失败" });
    }
  });

  // API: POST /api/projects/:id/slice - 切片视频
  // 输入：{ segmentDuration, maxSegments, startTime, endTime }
  app.post("/api/projects/:id/slice", async (req, res) => {
    try {
      const projectId = Number(req.params.id);
      const project = await storage.getProject(projectId);

      if (!project || !project.videoUrl) {
        return res.status(404).json({ message: "项目或视频未找到" });
      }

      const { sliceVideo } = await import("./replit_integrations/video/slicer");
      const videoPath = path.join(process.cwd(), "client/public", project.videoUrl);
      const outputDir = path.join(GENERATED_VIDEOS_DIR, `sliced_${projectId}`);

      const segments = await sliceVideo(videoPath, outputDir, req.body);

      res.json({ segments: segments.length, message: "视频切片完成" });
    } catch (error) {
      console.error("视频切片失败:", error);
      res.status(500).json({ message: "视频切片失败" });
    }
  });

  // API: GET /api/config - 获取系统配置
  app.get("/api/config", async (req, res) => {
    try {
      const { loadConfig } = await import("./config/settings");
      const config = loadConfig();
      // 隐藏敏感信息
      const safeConfig = {
        ...config,
        ai: { ...config.ai, apiKey: config.ai.apiKey ? "***" : "" }
      };
      res.json(safeConfig);
    } catch (error) {
      console.error("获取配置失败:", error);
      res.status(500).json({ message: "获取配置失败" });
    }
  });

  // API: PUT /api/config - 更新系统配置
  app.put("/api/config", async (req, res) => {
    try {
      const { saveConfig, validateConfig } = await import("./config/settings");
      const validation = validateConfig(req.body);

      if (!validation.valid) {
        return res.status(400).json({ message: "配置验证失败", errors: validation.errors });
      }

      saveConfig(req.body);
      res.json({ message: "配置更新成功" });
    } catch (error) {
      console.error("更新配置失败:", error);
      res.status(500).json({ message: "更新配置失败" });
    }
  });

  app.get("/api/hotspots", async (_req, res) => {
    const topics = await storage.listHotspots();
    res.json(topics);
  });

  app.post("/api/hotspots/fetch", async (_req, res) => {
    const topics = await fetchHotTopics();
    res.json(topics);
  });

  app.get("/api/settings", async (_req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.post("/api/settings", async (req, res) => {
    const { key, value } = req.body;
    await storage.updateSetting(key, value);
    res.json({ success: true });
  });

  app.post("/api/projects/:id/refine", async (req, res) => {
    const { id } = req.params;
    const { prompt } = req.body;
    // 逻辑：根据文字要求修正视频内容 (简化实现)
    await storage.updateProjectStatus(Number(id), "refining");
    // 这里应触发新的生成逻辑
    res.json({ success: true, message: "Refinement started" });
  });

  return httpServer;
}
