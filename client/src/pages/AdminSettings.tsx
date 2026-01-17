import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Settings, RefreshCw, Globe, Layers, Save } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function AdminSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
    } catch (err) {
      toast({ title: "加载配置失败", variant: "destructive" });
    }
  };

  const handleUpdate = async (key: string, value: string) => {
    try {
      await apiRequest("POST", "/api/settings", { key, value });
      toast({ title: "配置已更新" });
      fetchSettings();
    } catch (err) {
      toast({ title: "更新失败", variant: "destructive" });
    }
  };

  const fetchHotspots = async () => {
    setLoading(true);
    try {
      await apiRequest("POST", "/api/hotspots/fetch");
      toast({ title: "热点素材已同步" });
    } catch (err) {
      toast({ title: "同步失败", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-8 space-y-8 text-white">
      <div className="flex items-center gap-4 mb-8">
        <div className="p-3 bg-purple-500/20 rounded-2xl">
          <Settings className="w-8 h-8 text-purple-500" />
        </div>
        <div>
          <h1 className="text-4xl font-bold">后端管理中心</h1>
          <p className="text-zinc-400">配置系统参数、管理 AI 引擎与热点素材</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* 系统配置 */}
        <Card className="bg-zinc-900/50 border-white/10 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-400" />
              核心参数配置
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {settings.map((s) => (
              <div key={s.id} className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase">{s.key}</label>
                <div className="flex gap-2">
                  <Input 
                    defaultValue={s.value} 
                    className="bg-black/40 border-white/10" 
                    onBlur={(e) => handleUpdate(s.key, e.target.value)}
                  />
                  <Button size="icon" variant="ghost">
                    <Save className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
            {settings.length === 0 && <p className="text-zinc-500">暂无配置项，请在数据库中初始化。</p>}
          </CardContent>
        </Card>

        {/* 自动化任务 */}
        <Card className="bg-zinc-900/50 border-white/10 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-green-400" />
              素材采集任务
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
              <h3 className="font-bold mb-2">实时热点同步</h3>
              <p className="text-sm text-zinc-400 mb-4">从微博、抖音等平台爬取当前最热门的话题，作为视频生成的素材来源。</p>
              <Button 
                onClick={fetchHotspots} 
                disabled={loading}
                className="w-full bg-white text-black hover:bg-zinc-200"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                立即同步热点
              </Button>
            </div>

            <div className="p-4 bg-white/5 rounded-2xl border border-white/5 opacity-50">
              <h3 className="font-bold mb-2">1P 切片自动化 (开发中)</h3>
              <p className="text-sm text-zinc-400">自动对长视频进行精彩片段切片，并生成适配短视频平台的文案。</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
