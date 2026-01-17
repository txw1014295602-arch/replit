/**
 * 视频修改模块
 *
 * 功能：
 * 1. 根据文字要求修改视频内容
 * 2. 支持添加字幕、特效、转场
 * 3. 支持调整视频参数（速度、滤镜等）
 */

import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import { openai } from "./client";

const execAsync = promisify(exec);

/**
 * 视频修改配置接口
 */
export interface VideoModification {
  type: "subtitle" | "filter" | "speed" | "crop" | "transition" | "regenerate";
  params: any;
}

/**
 * 解析用户的文字修改要求
 *
 * @param userRequest - 用户的修改要求（自然语言）
 * @param videoInfo - 视频信息
 * @returns 结构化的修改配置
 */
export async function parseModificationRequest(
  userRequest: string,
  videoInfo: { duration: number; resolution: string }
): Promise<VideoModification[]> {
  const prompt = `
    用户想要修改视频，要求如下：
    "${userRequest}"

    视频信息：
    - 时长：${videoInfo.duration}秒
    - 分辨率：${videoInfo.resolution}

    请分析用户需求，返回JSON格式的修改配置数组：
    [
      {
        "type": "修改类型（subtitle/filter/speed/crop/transition/regenerate）",
        "params": {具体参数}
      }
    ]

    修改类型说明：
    - subtitle: 添加字幕，params: {text, position, style}
    - filter: 添加滤镜，params: {filterName, intensity}
    - speed: 调整速度，params: {factor}
    - crop: 裁剪视频，params: {x, y, width, height}
    - transition: 添加转场，params: {type, duration}
    - regenerate: 重新生成，params: {newPrompt}
  `;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "你是视频编辑专家。只输出有效的JSON格式。"
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const content = completion.choices[0].message.content;
    const result = JSON.parse(content || "{}");
    return result.modifications || [];
  } catch (error) {
    console.error("解析修改要求失败:", error);
    return [];
  }
}

/**
 * 为视频添加字幕
 *
 * @param videoPath - 原始视频路径
 * @param outputPath - 输出视频路径
 * @param subtitles - 字幕数组
 * @returns 输出视频路径
 */
export async function addSubtitles(
  videoPath: string,
  outputPath: string,
  subtitles: Array<{ text: string; startTime: number; endTime: number }>
): Promise<string> {
  // 创建SRT字幕文件
  const srtPath = videoPath.replace(/\.[^.]+$/, ".srt");
  let srtContent = "";

  subtitles.forEach((sub, index) => {
    const startTimeStr = formatSRTTime(sub.startTime);
    const endTimeStr = formatSRTTime(sub.endTime);
    srtContent += `${index + 1}\n${startTimeStr} --> ${endTimeStr}\n${sub.text}\n\n`;
  });

  fs.writeFileSync(srtPath, srtContent);

  // 使用FFmpeg将字幕烧录到视频中
  const command = `ffmpeg -i "${videoPath}" -vf "subtitles=${srtPath}" "${outputPath}"`;

  try {
    await execAsync(command);
    fs.unlinkSync(srtPath); // 清理临时字幕文件
    return outputPath;
  } catch (error) {
    if (fs.existsSync(srtPath)) {
      fs.unlinkSync(srtPath);
    }
    throw new Error(`添加字幕失败: ${error}`);
  }
}

/**
 * 格式化时间为SRT格式 (HH:MM:SS,mmm)
 */
function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 1000);

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

/**
 * 调整视频速度
 *
 * @param videoPath - 原始视频路径
 * @param outputPath - 输出视频路径
 * @param speedFactor - 速度倍数（0.5=慢速, 2.0=快速）
 * @returns 输出视频路径
 */
export async function adjustSpeed(
  videoPath: string,
  outputPath: string,
  speedFactor: number
): Promise<string> {
  // FFmpeg速度调整命令
  // setpts: 调整视频时间戳, atempo: 调整音频速度
  const videoFilter = `setpts=${1 / speedFactor}*PTS`;
  const audioFilter = `atempo=${speedFactor}`;

  const command = `ffmpeg -i "${videoPath}" -filter:v "${videoFilter}" -filter:a "${audioFilter}" "${outputPath}"`;

  try {
    await execAsync(command);
    return outputPath;
  } catch (error) {
    throw new Error(`调整速度失败: ${error}`);
  }
}

/**
 * 应用视频滤镜
 *
 * @param videoPath - 原始视频路径
 * @param outputPath - 输出视频路径
 * @param filterName - 滤镜名称（如：blur, sharpen, vintage等）
 * @returns 输出视频路径
 */
export async function applyFilter(
  videoPath: string,
  outputPath: string,
  filterName: string
): Promise<string> {
  // 预定义的滤镜效果
  const filters: Record<string, string> = {
    blur: "boxblur=2:1",
    sharpen: "unsharp=5:5:1.0:5:5:0.0",
    vintage: "curves=vintage",
    grayscale: "hue=s=0",
    brightness: "eq=brightness=0.1",
    contrast: "eq=contrast=1.2"
  };

  const filterString = filters[filterName] || filters.sharpen;
  const command = `ffmpeg -i "${videoPath}" -vf "${filterString}" "${outputPath}"`;

  try {
    await execAsync(command);
    return outputPath;
  } catch (error) {
    throw new Error(`应用滤镜失败: ${error}`);
  }
}
