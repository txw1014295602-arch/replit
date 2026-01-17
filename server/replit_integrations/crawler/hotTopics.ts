/**
 * 热点话题爬虫模块
 *
 * 功能：
 * 1. 从多个平台获取实时热点话题
 * 2. 支持微博、知乎、百度等热搜榜
 * 3. 提供统一的数据格式
 *
 * 注意：实际生产环境需要配置代理和反爬虫策略
 */

import { openai } from "../video/client";

/**
 * 热点话题接口
 */
export interface HotTopic {
  title: string;           // 话题标题
  description: string;     // 话题描述
  source: string;          // 来源平台（weibo, zhihu, baidu等）
  heat: number;            // 热度值
  url?: string;            // 原始链接
  keywords: string[];      // 关键词
  timestamp: number;       // 获取时间戳
}

/**
 * 模拟获取微博热搜
 *
 * 注意：这是示例实现，实际需要使用真实的API或爬虫
 * 生产环境建议使用：
 * 1. 官方API（需要申请）
 * 2. 第三方数据服务（如聚合数据、天行数据）
 * 3. 自建爬虫（需要处理反爬虫）
 */
async function fetchWeiboHotTopics(): Promise<HotTopic[]> {
  // 这里使用AI生成模拟数据，实际应该调用真实API
  const prompt = `生成5个当前可能的热门话题，返回JSON格式：
  [
    {
      "title": "话题标题",
      "description": "详细描述",
      "heat": 热度数值,
      "keywords": ["关键词1", "关键词2"]
    }
  ]
  要求：话题要真实、有趣、适合制作短视频`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "你是一个热点话题分析专家。只输出有效的JSON格式。"
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const content = completion.choices[0].message.content;
    const data = JSON.parse(content || "{}");
    const topics = data.topics || [];

    return topics.map((topic: any, index: number) => ({
      title: topic.title,
      description: topic.description,
      source: "weibo",
      heat: topic.heat || 100000 - index * 10000,
      keywords: topic.keywords || [],
      timestamp: Date.now()
    }));
  } catch (error) {
    console.error("获取微博热搜失败:", error);
    return [];
  }
}

/**
 * 模拟获取知乎热榜
 */
async function fetchZhihuHotTopics(): Promise<HotTopic[]> {
  // 实际应该调用知乎API或爬虫
  // 这里返回空数组，可以后续扩展
  return [];
}

/**
 * 模拟获取百度热搜
 */
async function fetchBaiduHotTopics(): Promise<HotTopic[]> {
  // 实际应该调用百度API或爬虫
  // 这里返回空数组，可以后续扩展
  return [];
}

/**
 * 获取所有平台的热点话题
 *
 * @param sources - 指定平台列表，默认所有平台
 * @returns 热点话题数组，按热度排序
 */
export async function getAllHotTopics(
  sources: string[] = ["weibo", "zhihu", "baidu"]
): Promise<HotTopic[]> {
  const allTopics: HotTopic[] = [];

  // 并发获取各平台数据
  const promises: Promise<HotTopic[]>[] = [];

  if (sources.includes("weibo")) {
    promises.push(fetchWeiboHotTopics());
  }
  if (sources.includes("zhihu")) {
    promises.push(fetchZhihuHotTopics());
  }
  if (sources.includes("baidu")) {
    promises.push(fetchBaiduHotTopics());
  }

  // 等待所有请求完成
  const results = await Promise.allSettled(promises);

  // 合并结果
  results.forEach(result => {
    if (result.status === "fulfilled") {
      allTopics.push(...result.value);
    }
  });

  // 按热度排序
  allTopics.sort((a, b) => b.heat - a.heat);

  return allTopics;
}

/**
 * 使用AI分析热点话题，生成适合短视频的内容
 *
 * @param topic - 热点话题
 * @returns 优化后的视频主题和脚本建议
 */
export async function analyzeTopicForVideo(topic: HotTopic): Promise<{
  videoTopic: string;
  suggestions: string[];
  estimatedDuration: number;
}> {
  const prompt = `
    分析以下热点话题，为其设计一个短视频方案：

    标题：${topic.title}
    描述：${topic.description}
    关键词：${topic.keywords.join(", ")}

    请返回JSON格式：
    {
      "videoTopic": "优化后的视频主题（简洁有吸引力）",
      "suggestions": ["建议1", "建议2", "建议3"],
      "estimatedDuration": 推荐时长（秒）
    }

    要求：
    1. 视频主题要吸引眼球
    2. 建议要具体可执行
    3. 时长在60-300秒之间
  `;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "你是短视频内容策划专家。只输出有效的JSON格式。"
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const content = completion.choices[0].message.content;
    const result = JSON.parse(content || "{}");

    return {
      videoTopic: result.videoTopic || topic.title,
      suggestions: result.suggestions || [],
      estimatedDuration: result.estimatedDuration || 180
    };
  } catch (error) {
    console.error("分析话题失败:", error);
    return {
      videoTopic: topic.title,
      suggestions: [],
      estimatedDuration: 180
    };
  }
}
