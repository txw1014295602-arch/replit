/**
 * AI 视频生成客户端模块
 *
 * 功能：
 * 1. 调用 OpenAI 兼容的 API 生成视频
 * 2. 查询视频生成状态
 * 3. 下载生成的视频
 * 4. 轮询等待视频完成
 *
 * 注意：虽然使用 OpenAI SDK，但实际调用的是阿里云通义千问 API
 */

import OpenAI from "openai";

// 初始化 OpenAI 客户端
// 实际连接到阿里云 DashScope API（通过环境变量配置）
export const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  // baseURL 在环境变量中配置为阿里云地址
});

/**
 * 生成视频
 *
 * @param prompt - 视频描述文本（提示词）
 * @param seconds - 视频时长（4、8 或 12 秒）
 * @param size - 视频分辨率
 * @returns 视频任务对象（包含任务 ID）
 *
 * 工作原理：
 * 1. 发送请求到 AI API
 * 2. 立即返回任务 ID（视频生成是异步的）
 * 3. 需要后续轮询查询生成状态
 */
export async function generateVideo(
  prompt: string,
  seconds: "4" | "8" | "12" = "12",
  size: "720x1280" | "1280x720" | "1024x1792" | "1792x1024" = "1280x720"
): Promise<OpenAI.Videos.Video> {
  const video = await openai.videos.create({
    prompt,              // 视频描述
    model: "sora-2",     // 模型名称（实际映射到阿里云模型）
    seconds,             // 时长
    size,                // 分辨率
  });

  return video;
}

/**
 * 查询视频生成状态
 *
 * @param videoId - 视频任务 ID
 * @returns 视频任务对象（包含状态信息）
 *
 * 可能的状态：
 * - "pending": 等待处理
 * - "processing": 生成中
 * - "completed": 已完成
 * - "failed": 失败
 */
export async function getVideoStatus(videoId: string): Promise<OpenAI.Videos.Video> {
  return await openai.videos.retrieve(videoId);
}

/**
 * 下载生成的视频
 *
 * @param videoId - 视频任务 ID
 * @returns 视频二进制数据（Buffer）
 *
 * 注意：只有状态为 "completed" 的视频才能下载
 */
export async function downloadVideo(videoId: string): Promise<Buffer> {
  const response = await openai.videos.downloadContent(videoId, {
    variant: "video",  // 下载视频（而不是缩略图）
  });

  // 将 ArrayBuffer 转换为 Node.js Buffer
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * 轮询等待视频生成完成
 *
 * @param videoId - 视频任务 ID
 * @param maxAttempts - 最大轮询次数（默认 60 次）
 * @param intervalMs - 轮询间隔（毫秒，默认 5000ms = 5秒）
 * @returns 已完成的视频任务对象
 *
 * 工作原理：
 * 1. 每隔 5 秒查询一次状态
 * 2. 如果状态为 "completed"，返回结果
 * 3. 如果状态为 "failed"，抛出错误
 * 4. 如果超过最大次数（60次 × 5秒 = 5分钟），抛出超时错误
 */
export async function waitForVideoCompletion(
  videoId: string,
  maxAttempts: number = 60,
  intervalMs: number = 5000
): Promise<OpenAI.Videos.Video> {
  for (let i = 0; i < maxAttempts; i++) {
    // 查询当前状态
    const video = await getVideoStatus(videoId);

    // 如果已完成，返回结果
    if (video.status === "completed") {
      return video;
    }

    // 如果失败，抛出错误
    if (video.status === "failed") {
      throw new Error(`视频生成失败: ${video.error?.message || "未知错误"}`);
    }

    // 等待指定时间后再次查询
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  // 超时错误
  throw new Error("视频生成超时");
}
