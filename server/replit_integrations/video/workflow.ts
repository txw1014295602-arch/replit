/**
 * 视频生成工作流模块
 *
 * 功能：
 * 1. 根据主题生成视频脚本（使用 AI）
 * 2. 为每个场景生成视频片段（使用 AI 视频生成）
 * 3. 拼接所有视频片段成完整视频
 *
 * 工作流程：
 * pending → generating_script → generating_videos → concatenating → completed
 */

import { generateVideo, waitForVideoCompletion, downloadVideo } from "./client";
import { concatenateVideos } from "./concatenate";
import { storage } from "../../storage";
import * as fs from "fs";
import * as path from "path";
import { openai } from "./client";

// 视频文件存储目录（前端可访问的 public 目录）
const VIDEOS_DIR = path.join(process.cwd(), "client/public/generated_videos");

// 确保视频目录存在，如果不存在则创建
if (!fs.existsSync(VIDEOS_DIR)) {
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
}

/**
 * 脚本场景接口
 * 每个场景代表视频中的一个 12 秒片段
 */
interface ScriptScene {
  caption: string;        // 场景描述文本（显示给用户）
  video_prompt: string;   // AI 视频生成提示词（详细的视觉描述）
  order: number;          // 播放顺序（1, 2, 3...）
}

/**
 * 视频脚本接口
 * 包含多个场景的完整脚本
 */
interface VideoScript {
  scenes: ScriptScene[];  // 场景数组
}

/**
 * 生成视频脚本
 *
 * @param topic - 视频主题（用户输入）
 * @param durationSeconds - 期望的视频时长（秒）
 * @returns 包含多个场景的视频脚本
 *
 * 工作原理：
 * 1. 计算需要多少个 12 秒的片段
 * 2. 使用 GPT-4o 生成结构化的 JSON 脚本
 * 3. 每个场景包含描述文本和详细的视频生成提示词
 */
export async function generateVideoScript(
  topic: string,
  durationSeconds: number
): Promise<VideoScript> {
  // 计算需要的片段数量（每个片段 12 秒）
  // 例如：300 秒 ÷ 12 = 25 个片段
  const numSegments = Math.ceil(durationSeconds / 12);

  // 构建 AI 提示词，要求生成结构化的视频脚本
  const prompt = `
    创建一个关于"${topic}"的视频脚本，总时长为 ${durationSeconds} 秒。
    视频将由 ${numSegments} 个片段组成，每个片段 12 秒。

    返回一个包含 "scenes" 数组的 JSON 对象。
    每个场景应包含：
    - "caption": 简短的描述文本（最多 15 个词），描述这个片段中发生的事情
    - "video_prompt": 详细、生动的描述，用于 AI 视频生成器（Sora）创建这个 12 秒的视频片段
      要非常具体地描述动作、镜头角度、光线和行为。让每个片段在视觉上独特且引人入胜
    - "order": 数字（1, 2, 3, ...）

    生成恰好 ${numSegments} 个场景，它们流畅地组合在一起，讲述关于 ${topic} 的连贯故事。
    确保片段之间有平滑的叙事连续性。
  `;

  // 调用 OpenAI API（实际使用阿里云通义千问）
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",  // 实际映射到阿里云的 qwen-plus 模型
    messages: [
      {
        role: "system",
        content: "你是一位专业的视频导演，擅长 AI 生成视频内容。只输出有效的 JSON 格式。"
      },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" }  // 强制返回 JSON 格式
  });

  // 解析 AI 返回的 JSON 脚本
  const scriptContent = completion.choices[0].message.content;
  const script = JSON.parse(scriptContent || "{}");

  // 验证脚本格式是否正确
  if (!script.scenes || !Array.isArray(script.scenes)) {
    throw new Error("脚本格式无效：缺少 scenes 数组");
  }

  return script as VideoScript;
}

/**
 * 生成单个视频片段
 *
 * @param projectId - 项目 ID
 * @param scene - 场景信息（包含提示词）
 * @param sceneId - 场景数据库 ID
 * @returns 视频文件的本地路径
 *
 * 工作流程：
 * 1. 调用 AI API 开始视频生成任务
 * 2. 保存任务 ID 到数据库
 * 3. 轮询等待视频生成完成（约 2-5 分钟）
 * 4. 下载生成的视频
 * 5. 保存到本地磁盘
 */
async function generateVideoSegment(
  projectId: number,
  scene: ScriptScene,
  sceneId: number
): Promise<string> {
  console.log(`正在为项目 ${projectId} 生成第 ${scene.order} 个视频片段...`);

  // 步骤 1: 启动视频生成任务
  // 参数：提示词、时长（12秒）、分辨率（1280x720）
  const videoJob = await generateVideo(scene.video_prompt, "12", "1280x720");

  // 步骤 2: 更新数据库，保存任务 ID 和状态
  await storage.updateScene(sceneId, {
    videoJobId: videoJob.id,      // AI 任务 ID（用于查询进度）
    status: "generating",          // 状态：生成中
  });

  // 步骤 3: 等待视频生成完成（轮询检查状态）
  const completedJob = await waitForVideoCompletion(videoJob.id);

  // 步骤 4: 下载生成的视频（二进制数据）
  const videoBuffer = await downloadVideo(completedJob.id);

  // 步骤 5: 保存到磁盘
  // 文件名格式：project_1_segment_2_1234567890.mp4
  const filename = `project_${projectId}_segment_${scene.order}_${Date.now()}.mp4`;
  const filepath = path.join(VIDEOS_DIR, filename);
  fs.writeFileSync(filepath, videoBuffer);

  console.log(`视频片段 ${scene.order} 生成完成: ${filename}`);

  return filepath;
}

/**
 * 主工作流：生成完整的视频项目
 *
 * @param projectId - 项目 ID
 * @param topic - 视频主题
 * @param durationSeconds - 期望时长（秒）
 *
 * 完整流程：
 * 1. 生成脚本（generating_script）
 * 2. 创建场景记录
 * 3. 生成视频片段（generating_videos）
 * 4. 拼接视频（concatenating）
 * 5. 标记完成（completed）
 *
 * 注意：此函数在后台异步执行，不阻塞 API 响应
 */
export async function generateCompleteVideo(
  projectId: number,
  topic: string,
  durationSeconds: number
): Promise<void> {
  try {
    // ========== 步骤 1: 生成脚本 ==========
    console.log(`正在为项目 ${projectId} 生成脚本...`);
    await storage.updateProjectStatus(projectId, "generating_script");

    // 调用 AI 生成视频脚本
    const script = await generateVideoScript(topic, durationSeconds);
    // 保存脚本到数据库
    await storage.updateProject(projectId, { script });

    console.log(`脚本生成完成，共 ${script.scenes.length} 个场景`);

    // ========== 步骤 2: 创建场景记录 ==========
    // 为每个场景在数据库中创建记录，用于跟踪生成进度
    const sceneRecords = [];
    for (const scene of script.scenes) {
      const sceneRecord = await storage.addScene({
        projectId,
        caption: scene.caption,    // 场景描述
        order: scene.order,        // 播放顺序
        status: "pending",         // 初始状态：待处理
      });
      // 保存场景信息和数据库 ID 的映射
      sceneRecords.push({ ...scene, sceneId: sceneRecord.id });
    }

    // ========== 步骤 3: 生成视频片段 ==========
    console.log(`正在生成 ${script.scenes.length} 个视频片段...`);
    await storage.updateProjectStatus(projectId, "generating_videos");

    const videoFiles: string[] = [];  // 存储所有生成的视频文件路径

    // 逐个生成视频片段（顺序执行，因为 AI API 有并发限制）
    for (const sceneData of sceneRecords) {
      try {
        // 调用 AI 生成单个视频片段
        const videoPath = await generateVideoSegment(
          projectId,
          sceneData,
          sceneData.sceneId
        );
        videoFiles.push(videoPath);

        // 更新场景记录，保存视频 URL
        const relativeUrl = `/generated_videos/${path.basename(videoPath)}`;
        await storage.updateScene(sceneData.sceneId, {
          videoUrl: relativeUrl,     // 前端可访问的相对路径
          status: "completed",       // 状态：已完成
        });
      } catch (error) {
        // 如果某个片段生成失败，标记错误并停止整个流程
        console.error(`片段 ${sceneData.order} 生成失败:`, error);
        await storage.updateScene(sceneData.sceneId, { status: "error" });
        throw error;  // 抛出错误，触发外层 catch
      }
    }

    // ========== 步骤 4: 拼接视频 ==========
    console.log(`正在拼接 ${videoFiles.length} 个视频片段...`);
    await storage.updateProjectStatus(projectId, "concatenating");

    // 生成最终视频的文件名
    const finalFilename = `project_${projectId}_final_${Date.now()}.mp4`;
    const finalPath = path.join(VIDEOS_DIR, finalFilename);

    // 使用 FFmpeg 拼接所有视频片段
    await concatenateVideos(videoFiles, finalPath);

    // 保存最终视频的 URL 到数据库
    const finalUrl = `/generated_videos/${finalFilename}`;
    await storage.updateProject(projectId, { videoUrl: finalUrl });

    // ========== 步骤 5: 标记完成 ==========
    await storage.updateProjectStatus(projectId, "completed");
    console.log(`项目 ${projectId} 生成成功！`);

  } catch (error) {
    // 错误处理：任何步骤失败都会更新项目状态为 error
    console.error(`项目 ${projectId} 视频生成失败:`, error);
    await storage.updateProjectStatus(projectId, "error");
    throw error;
  }
}
