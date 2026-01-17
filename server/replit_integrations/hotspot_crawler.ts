import axios from "axios";
import * as cheerio from "cheerio";
import { storage } from "../storage";

export async function fetchHotTopics() {
  try {
    // 模拟爬取微博热搜 (实际生产中需使用代理或API)
    // 这里作为一个示例逻辑
    const response = await axios.get("https://s.weibo.com/top/summary", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
      }
    });
    const $ = cheerio.load(response.data);
    const topics: any[] = [];

    $(".td-02 a").each((i, el) => {
      if (i > 10) return; // 只取前10个
      const title = $(el).text();
      const url = "https://s.weibo.com" + $(el).attr("href");
      topics.push({ title, url, source: "weibo" });
    });

    // 存储到数据库
    for (const topic of topics) {
      await storage.createHotspot(topic);
    }
    
    return topics;
  } catch (error) {
    console.error("爬取热搜失败:", error);
    return [];
  }
}
