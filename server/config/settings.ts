/**
 * 系统配置管理模块
 *
 * 功能：
 * 1. 管理系统配置参数
 * 2. 提供配置的读取和更新接口
 * 3. 支持配置验证
 */

import * as fs from "fs";
import * as path from "path";

/**
 * 系统配置接口
 */
export interface SystemConfig {
  // AI API 配置
  ai: {
    apiKey: string;
    baseUrl: string;
    model: string;
  };

  // 数据库配置
  database: {
    url: string;
  };

  // 视频生成配置
  video: {
    defaultDuration: number;      // 默认视频时长（秒）
    maxDuration: number;           // 最大视频时长（秒）
    defaultResolution: string;     // 默认分辨率
    segmentDuration: number;       // 片段时长（秒）
  };

  // 热点爬虫配置
  crawler: {
    enabled: boolean;              // 是否启用爬虫
    sources: string[];             // 数据源列表
    updateInterval: number;        // 更新间隔（分钟）
  };
}

const CONFIG_FILE = path.join(process.cwd(), "config.json");

/**
 * 默认配置
 */
const DEFAULT_CONFIG: SystemConfig = {
  ai: {
    apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "",
    baseUrl: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "https://api.openai.com/v1",
    model: "gpt-4o"
  },
  database: {
    url: process.env.DATABASE_URL || ""
  },
  video: {
    defaultDuration: 300,
    maxDuration: 600,
    defaultResolution: "1280x720",
    segmentDuration: 12
  },
  crawler: {
    enabled: true,
    sources: ["weibo", "zhihu", "baidu"],
    updateInterval: 30
  }
};

/**
 * 读取配置文件
 */
export function loadConfig(): SystemConfig {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const content = fs.readFileSync(CONFIG_FILE, "utf-8");
      const config = JSON.parse(content);
      return { ...DEFAULT_CONFIG, ...config };
    }
  } catch (error) {
    console.error("读取配置文件失败:", error);
  }
  return DEFAULT_CONFIG;
}

/**
 * 保存配置文件
 */
export function saveConfig(config: Partial<SystemConfig>): void {
  try {
    const currentConfig = loadConfig();
    const newConfig = { ...currentConfig, ...config };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(newConfig, null, 2));
  } catch (error) {
    console.error("保存配置文件失败:", error);
    throw new Error("保存配置失败");
  }
}

/**
 * 验证配置
 */
export function validateConfig(config: Partial<SystemConfig>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (config.ai?.apiKey && config.ai.apiKey.length < 10) {
    errors.push("AI API Key 格式不正确");
  }

  if (config.video?.defaultDuration && (config.video.defaultDuration < 60 || config.video.defaultDuration > 600)) {
    errors.push("默认视频时长必须在 60-600 秒之间");
  }

  return { valid: errors.length === 0, errors };
}
