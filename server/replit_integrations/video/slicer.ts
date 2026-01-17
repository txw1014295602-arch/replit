/**
 * 视频切片模块
 *
 * 功能：
 * 1. 将长视频切分成多个短片段
 * 2. 支持按时长、场景、关键帧切分
 * 3. 自动识别精彩片段
 *
 * 使用 FFmpeg 进行视频处理
 */

import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import { openai } from "./client";

const execAsync = promisify(exec);

/**
 * 视频切片配置接口
 */
export interface SliceConfig {
  segmentDuration?: number;    // 每段时长（秒），默认12秒
  maxSegments?: number;         // 最大片段数，默认不限制
  startTime?: number;           // 开始时间（秒）
  endTime?: number;             // 结束时间（秒）
  useAIAnalysis?: boolean;      // 是否使用AI分析精彩片段
}

/**
 * 视频片段信息
 */
export interface VideoSegment {
  index: number;                // 片段索引
  startTime: number;            // 开始时间（秒）
  endTime: number;              // 结束时间（秒）
  duration: number;             // 时长（秒）
  filePath: string;             // 文件路径
  score?: number;               // AI评分（0-100）
  description?: string;         // 片段描述
}

/**
 * 获取视频时长
 *
 * @param videoPath - 视频文件路径
 * @returns 视频时长（秒）
 */
export async function getVideoDuration(videoPath: string): Promise<number> {
  const command = `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`;

  try {
    const { stdout } = await execAsync(command);
    return parseFloat(stdout.trim());
  } catch (error) {
    throw new Error(`获取视频时长失败: ${error}`);
  }
}

/**
 * 提取视频关键帧（用于AI分析）
 *
 * @param videoPath - 视频文件路径
 * @param outputDir - 输出目录
 * @param interval - 提取间隔（秒），默认每5秒提取一帧
 * @returns 关键帧图片路径数组
 */
async function extractKeyframes(
  videoPath: string,
  outputDir: string,
  interval: number = 5
): Promise<string[]> {
  // 确保输出目录存在
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // FFmpeg命令：每N秒提取一帧
  // -vf fps=1/5 表示每5秒提取一帧
  const outputPattern = path.join(outputDir, "frame_%04d.jpg");
  const command = `ffmpeg -i "${videoPath}" -vf "fps=1/${interval}" "${outputPattern}"`;

  try {
    await execAsync(command);

    // 读取生成的所有图片文件
    const files = fs.readdirSync(outputDir)
      .filter(f => f.startsWith("frame_") && f.endsWith(".jpg"))
      .sort()
      .map(f => path.join(outputDir, f));

    return files;
  } catch (error) {
    throw new Error(`提取关键帧失败: ${error}`);
  }
}

/**
 * 切分视频为多个片段
 *
 * @param videoPath - 原始视频路径
 * @param outputDir - 输出目录
 * @param config - 切片配置
 * @returns 视频片段信息数组
 */
export async function sliceVideo(
  videoPath: string,
  outputDir: string,
  config: SliceConfig = {}
): Promise<VideoSegment[]> {
  // 默认配置
  const {
    segmentDuration = 12,
    maxSegments,
    startTime = 0,
    endTime,
    useAIAnalysis = false
  } = config;

  // 确保输出目录存在
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 获取视频总时长
  const totalDuration = await getVideoDuration(videoPath);
  const effectiveEndTime = endTime || totalDuration;

  // 计算切片数量
  const availableDuration = effectiveEndTime - startTime;
  let numSegments = Math.ceil(availableDuration / segmentDuration);

  if (maxSegments && numSegments > maxSegments) {
    numSegments = maxSegments;
  }

  console.log(`视频总时长: ${totalDuration}秒, 将切分为 ${numSegments} 个片段`);

  const segments: VideoSegment[] = [];

  // 逐个切分视频片段
  for (let i = 0; i < numSegments; i++) {
    const segmentStartTime = startTime + i * segmentDuration;
    const segmentEndTime = Math.min(segmentStartTime + segmentDuration, effectiveEndTime);
    const segmentActualDuration = segmentEndTime - segmentStartTime;

    // 生成输出文件名
    const outputFilename = `segment_${i + 1}_${Date.now()}.mp4`;
    const outputPath = path.join(outputDir, outputFilename);

    // FFmpeg 切片命令
    // -ss: 开始时间, -t: 持续时间, -c copy: 直接复制流（快速）
    const command = `ffmpeg -ss ${segmentStartTime} -i "${videoPath}" -t ${segmentActualDuration} -c copy "${outputPath}"`;

    try {
      await execAsync(command);

      segments.push({
        index: i + 1,
        startTime: segmentStartTime,
        endTime: segmentEndTime,
        duration: segmentActualDuration,
        filePath: outputPath
      });

      console.log(`片段 ${i + 1} 切分完成: ${outputFilename}`);
    } catch (error) {
      console.error(`切分片段 ${i + 1} 失败:`, error);
    }
  }

  return segments;
}
