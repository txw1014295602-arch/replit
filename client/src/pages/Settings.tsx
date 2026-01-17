/**
 * 系统配置页面
 *
 * 功能：
 * 1. 显示和编辑系统配置
 * 2. 包括AI配置、视频配置、爬虫配置
 * 3. 配置验证和保存
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, Settings as SettingsIcon } from "lucide-react";

interface SystemConfig {
  ai: {
    apiKey: string;
    baseUrl: string;
    model: string;
  };
  video: {
    defaultDuration: number;
    maxDuration: number;
    defaultResolution: string;
    segmentDuration: number;
  };
  crawler: {
    enabled: boolean;
    sources: string[];
    updateInterval: number;
  };
}

export default function Settings() {
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  // 加载配置
  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await fetch("/api/config");
      const data = await response.json();
      setConfig(data);
    } catch (error) {
      toast({
        title: "加载失败",
        description: "无法加载系统配置",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // 保存配置
  const saveConfig = async () => {
    if (!config) return;

    setSaving(true);
    try {
      const response = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config)
      });

      if (response.ok) {
        toast({
          title: "保存成功",
          description: "系统配置已更新"
        });
      } else {
        const error = await response.json();
        toast({
          title: "保存失败",
          description: error.message || "配置验证失败",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "保存失败",
        description: "无法保存系统配置",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!config) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-zinc-500">无法加载配置</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-zinc-950 to-black">
      <header className="px-6 py-8 md:py-12 flex justify-center">
        <h1 className="text-3xl md:text-5xl font-display font-extrabold tracking-tight text-center flex items-center gap-3">
          <SettingsIcon className="w-10 h-10 text-purple-400" />
          <span className="text-white">系统配置</span>
        </h1>
      </header>

      <main className="container max-w-4xl mx-auto px-4">
        <div className="bg-zinc-900/50 backdrop-blur-sm rounded-3xl border border-zinc-800 p-8 space-y-8">
          {/* AI 配置部分 */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4">AI 配置</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="apiKey" className="text-zinc-300">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  value={config.ai.apiKey}
                  onChange={(e) => setConfig({ ...config, ai: { ...config.ai, apiKey: e.target.value } })}
                  className="mt-2 bg-zinc-800 border-zinc-700 text-white"
                  placeholder="sk-..."
                />
              </div>
              <div>
                <Label htmlFor="baseUrl" className="text-zinc-300">Base URL</Label>
                <Input
                  id="baseUrl"
                  value={config.ai.baseUrl}
                  onChange={(e) => setConfig({ ...config, ai: { ...config.ai, baseUrl: e.target.value } })}
                  className="mt-2 bg-zinc-800 border-zinc-700 text-white"
                  placeholder="https://api.openai.com/v1"
                />
              </div>
            </div>
          </section>

          {/* 视频配置部分 */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4">视频配置</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="defaultDuration" className="text-zinc-300">默认时长（秒）</Label>
                <Input
                  id="defaultDuration"
                  type="number"
                  value={config.video.defaultDuration}
                  onChange={(e) => setConfig({ ...config, video: { ...config.video, defaultDuration: Number(e.target.value) } })}
                  className="mt-2 bg-zinc-800 border-zinc-700 text-white"
                  min={60}
                  max={600}
                />
              </div>
              <div>
                <Label htmlFor="segmentDuration" className="text-zinc-300">片段时长（秒）</Label>
                <Input
                  id="segmentDuration"
                  type="number"
                  value={config.video.segmentDuration}
                  onChange={(e) => setConfig({ ...config, video: { ...config.video, segmentDuration: Number(e.target.value) } })}
                  className="mt-2 bg-zinc-800 border-zinc-700 text-white"
                  min={4}
                  max={12}
                />
              </div>
            </div>
          </section>

          {/* 爬虫配置部分 */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4">热点爬虫配置</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="crawlerEnabled" className="text-zinc-300">启用爬虫</Label>
                <Switch
                  id="crawlerEnabled"
                  checked={config.crawler.enabled}
                  onCheckedChange={(checked) => setConfig({ ...config, crawler: { ...config.crawler, enabled: checked } })}
                />
              </div>
              <div>
                <Label htmlFor="updateInterval" className="text-zinc-300">更新间隔（分钟）</Label>
                <Input
                  id="updateInterval"
                  type="number"
                  value={config.crawler.updateInterval}
                  onChange={(e) => setConfig({ ...config, crawler: { ...config.crawler, updateInterval: Number(e.target.value) } })}
                  className="mt-2 bg-zinc-800 border-zinc-700 text-white"
                  min={5}
                  max={1440}
                />
              </div>
            </div>
          </section>

          {/* 保存按钮 */}
          <div className="flex justify-end pt-4">
            <Button
              onClick={saveConfig}
              disabled={saving}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  保存配置
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
