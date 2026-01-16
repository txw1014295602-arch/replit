import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execAsync = promisify(exec);

/**
 * Concatenate multiple video files into a single video
 * @param videoFiles - Array of video file paths to concatenate
 * @param outputPath - Path for the output video file
 * @returns Path to the concatenated video
 */
export async function concatenateVideos(
  videoFiles: string[],
  outputPath: string
): Promise<string> {
  if (videoFiles.length === 0) {
    throw new Error("No video files provided for concatenation");
  }

  if (videoFiles.length === 1) {
    // If only one video, just copy it
    fs.copyFileSync(videoFiles[0], outputPath);
    return outputPath;
  }

  // Create a temporary file list for ffmpeg
  const fileListPath = path.join(path.dirname(outputPath), `filelist_${Date.now()}.txt`);
  const fileListContent = videoFiles.map(file => `file '${file}'`).join("\n");

  fs.writeFileSync(fileListPath, fileListContent);

  try {
    // Use ffmpeg to concatenate videos
    const command = `ffmpeg -f concat -safe 0 -i "${fileListPath}" -c copy "${outputPath}"`;
    await execAsync(command);

    // Clean up the file list
    fs.unlinkSync(fileListPath);

    return outputPath;
  } catch (error) {
    // Clean up on error
    if (fs.existsSync(fileListPath)) {
      fs.unlinkSync(fileListPath);
    }
    throw new Error(`Video concatenation failed: ${error}`);
  }
}
