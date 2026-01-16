import { generateVideo, waitForVideoCompletion, downloadVideo } from "./client";
import { concatenateVideos } from "./concatenate";
import { storage } from "../../storage";
import * as fs from "fs";
import * as path from "path";
import { openai } from "./client";

const VIDEOS_DIR = path.join(process.cwd(), "client/public/generated_videos");

// Ensure videos directory exists
if (!fs.existsSync(VIDEOS_DIR)) {
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
}

interface ScriptScene {
  caption: string;
  video_prompt: string;
  order: number;
}

interface VideoScript {
  scenes: ScriptScene[];
}

/**
 * Generate a video script based on the topic and desired duration
 */
export async function generateVideoScript(
  topic: string,
  durationSeconds: number
): Promise<VideoScript> {
  // Calculate number of 12-second segments needed
  const numSegments = Math.ceil(durationSeconds / 12);

  const prompt = `
    Create a video script about "${topic}" that will be ${durationSeconds} seconds long.
    The video will be composed of ${numSegments} segments, each 12 seconds long.

    Return a JSON object with a "scenes" array.
    Each scene should have:
    - "caption": A short descriptive text (max 15 words) that describes what's happening in this segment.
    - "video_prompt": A detailed, vivid description for an AI video generator (Sora) to create this 12-second video segment.
      Be very specific about motion, camera angles, lighting, and action. Make each segment visually distinct and engaging.
    - "order": number (1, 2, 3, ...)

    Generate exactly ${numSegments} scenes that flow together to tell a cohesive story about ${topic}.
    Make sure there's smooth narrative continuity between segments.
  `;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "You are a creative video director specializing in AI-generated video content. Output valid JSON only."
      },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" }
  });

  const scriptContent = completion.choices[0].message.content;
  const script = JSON.parse(scriptContent || "{}");

  if (!script.scenes || !Array.isArray(script.scenes)) {
    throw new Error("Invalid script format");
  }

  return script as VideoScript;
}

/**
 * Generate a single video segment
 */
async function generateVideoSegment(
  projectId: number,
  scene: ScriptScene,
  sceneId: number
): Promise<string> {
  console.log(`Generating video segment ${scene.order} for project ${projectId}...`);

  // Start video generation
  const videoJob = await generateVideo(scene.video_prompt, "12", "1280x720");

  // Update scene with job ID
  await storage.updateScene(sceneId, {
    videoJobId: videoJob.id,
    status: "generating",
  });

  // Wait for completion
  const completedJob = await waitForVideoCompletion(videoJob.id);

  // Download video
  const videoBuffer = await downloadVideo(completedJob.id);

  // Save to disk
  const filename = `project_${projectId}_segment_${scene.order}_${Date.now()}.mp4`;
  const filepath = path.join(VIDEOS_DIR, filename);
  fs.writeFileSync(filepath, videoBuffer);

  console.log(`Video segment ${scene.order} completed: ${filename}`);

  return filepath;
}

/**
 * Main workflow to generate a complete video project
 */
export async function generateCompleteVideo(
  projectId: number,
  topic: string,
  durationSeconds: number
): Promise<void> {
  try {
    // Step 1: Generate script
    console.log(`Generating script for project ${projectId}...`);
    await storage.updateProjectStatus(projectId, "generating_script");

    const script = await generateVideoScript(topic, durationSeconds);
    await storage.updateProject(projectId, { script });

    console.log(`Script generated with ${script.scenes.length} scenes`);

    // Step 2: Create scene records in database
    const sceneRecords = [];
    for (const scene of script.scenes) {
      const sceneRecord = await storage.addScene({
        projectId,
        caption: scene.caption,
        order: scene.order,
        status: "pending",
      });
      sceneRecords.push({ ...scene, sceneId: sceneRecord.id });
    }

    // Step 3: Generate video segments
    console.log(`Generating ${script.scenes.length} video segments...`);
    await storage.updateProjectStatus(projectId, "generating_videos");

    const videoFiles: string[] = [];
    for (const sceneData of sceneRecords) {
      try {
        const videoPath = await generateVideoSegment(
          projectId,
          sceneData,
          sceneData.sceneId
        );
        videoFiles.push(videoPath);

        // Update scene with video URL
        const relativeUrl = `/generated_videos/${path.basename(videoPath)}`;
        await storage.updateScene(sceneData.sceneId, {
          videoUrl: relativeUrl,
          status: "completed",
        });
      } catch (error) {
        console.error(`Failed to generate segment ${sceneData.order}:`, error);
        await storage.updateScene(sceneData.sceneId, { status: "error" });
        throw error;
      }
    }

    // Step 4: Concatenate videos
    console.log(`Concatenating ${videoFiles.length} video segments...`);
    await storage.updateProjectStatus(projectId, "concatenating");

    const finalFilename = `project_${projectId}_final_${Date.now()}.mp4`;
    const finalPath = path.join(VIDEOS_DIR, finalFilename);

    await concatenateVideos(videoFiles, finalPath);

    const finalUrl = `/generated_videos/${finalFilename}`;
    await storage.updateProject(projectId, { videoUrl: finalUrl });

    // Step 5: Mark as completed
    await storage.updateProjectStatus(projectId, "completed");
    console.log(`Project ${projectId} completed successfully!`);

  } catch (error) {
    console.error(`Video generation failed for project ${projectId}:`, error);
    await storage.updateProjectStatus(projectId, "error");
    throw error;
  }
}
