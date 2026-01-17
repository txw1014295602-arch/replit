/**
 * 视频拼接模块
 *
 * 功能：使用 FFmpeg 将多个视频片段拼接成一个完整视频
 *
 * FFmpeg 命令说明：
 * ffmpeg -f concat -safe 0 -i filelist.txt -c copy output.mp4
 * - `-f concat`: 使用 concat 格式（拼接模式）
 * - `-safe 0`: 允许使用绝对路径
 * - `-i filelist.txt`: 输入文件列表
 * - `-c copy`: 直接复制流（不重新编码，速度快）
 */

import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

// 将 exec 转换为 Promise 版本
const execAsync = promisify(exec);

/**
 * 拼接多个视频文件
 *
 * @param videoFiles - 视频文件路径数组（按顺序）
 * @param outputPath - 输出视频的路径
 * @returns 输出视频的路径
 *
 * 工作原理：
 * 1. 创建临时文件列表（FFmpeg 格式）
 * 2. 调用 FFmpeg 命令拼接视频
 * 3. 清理临时文件
 */
export async function concatenateVideos(
  videoFiles: string[],
  outputPath: string
): Promise<string> {
  // 验证：至少需要一个视频文件
  if (videoFiles.length === 0) {
    throw new Error("没有提供视频文件用于拼接");
  }

  // 优化：如果只有一个视频，直接复制
  if (videoFiles.length === 1) {
    fs.copyFileSync(videoFiles[0], outputPath);
    return outputPath;
  }

  // 步骤 1: 创建 FFmpeg 文件列表
  // 格式：file '/path/to/video1.mp4'
  //       file '/path/to/video2.mp4'
  const fileListPath = path.join(path.dirname(outputPath), `filelist_${Date.now()}.txt`);
  const fileListContent = videoFiles.map(file => `file '${file}'`).join("\n");

  fs.writeFileSync(fileListPath, fileListContent);

  try {
    // 步骤 2: 执行 FFmpeg 拼接命令
    // -c copy 表示直接复制流，不重新编码（速度快，无质量损失）
    const command = `ffmpeg -f concat -safe 0 -i "${fileListPath}" -c copy "${outputPath}"`;
    await execAsync(command);

    // 步骤 3: 清理临时文件
    fs.unlinkSync(fileListPath);

    return outputPath;
  } catch (error) {
    // 错误处理：清理临时文件
    if (fs.existsSync(fileListPath)) {
      fs.unlinkSync(fileListPath);
    }
    throw new Error(`视频拼接失败: ${error}`);
  }
}
