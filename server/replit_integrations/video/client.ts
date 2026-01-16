import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

/**
 * Generate a video using OpenAI's video API (Sora)
 * @param prompt - Text description of the video to generate
 * @param seconds - Duration in seconds (4, 8, or 12)
 * @param size - Video resolution
 * @returns Video job object with ID for tracking
 */
export async function generateVideo(
  prompt: string,
  seconds: "4" | "8" | "12" = "12",
  size: "720x1280" | "1280x720" | "1024x1792" | "1792x1024" = "1280x720"
): Promise<OpenAI.Videos.Video> {
  const video = await openai.videos.create({
    prompt,
    model: "sora-2",
    seconds,
    size,
  });

  return video;
}

/**
 * Check the status of a video generation job
 * @param videoId - The video job ID
 * @returns Updated video job object
 */
export async function getVideoStatus(videoId: string): Promise<OpenAI.Videos.Video> {
  return await openai.videos.retrieve(videoId);
}

/**
 * Download the generated video content
 * @param videoId - The video job ID
 * @returns Video buffer
 */
export async function downloadVideo(videoId: string): Promise<Buffer> {
  const response = await openai.videos.downloadContent(videoId, {
    variant: "video",
  });

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Poll a video job until it completes or fails
 * @param videoId - The video job ID
 * @param maxAttempts - Maximum number of polling attempts
 * @param intervalMs - Polling interval in milliseconds
 * @returns Completed video job object
 */
export async function waitForVideoCompletion(
  videoId: string,
  maxAttempts: number = 60,
  intervalMs: number = 5000
): Promise<OpenAI.Videos.Video> {
  for (let i = 0; i < maxAttempts; i++) {
    const video = await getVideoStatus(videoId);

    if (video.status === "completed") {
      return video;
    }

    if (video.status === "failed") {
      throw new Error(`Video generation failed: ${video.error?.message || "Unknown error"}`);
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  throw new Error("Video generation timed out");
}
