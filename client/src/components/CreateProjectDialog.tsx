import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateProject } from "@/hooks/use-projects";
import { Loader2, Sparkles, Video, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CreateProjectDialog() {
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("60");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createProject = useCreateProject();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    try {
      const project = await createProject.mutateAsync({ 
        topic, 
        duration: parseInt(duration) 
      });
      toast({
        title: "Directing masterpiece! 🎬",
        description: "We're synthesizing your documentary now.",
      });
      setLocation(`/project/${project.id}`);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create project",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="glass-card rounded-[2.5rem] p-1 overflow-hidden">
        <div className="bg-zinc-900/95 rounded-[2.2rem] p-6 sm:p-10">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-purple-500 to-blue-600 mb-6 shadow-2xl shadow-purple-500/20">
              <Video className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-4xl font-display font-bold text-white mb-3">
              Documentary Engine
            </h2>
            <p className="text-zinc-400 text-lg leading-relaxed">
              Synthesize immersive cinematic videos from simple text prompts.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-zinc-500 ml-1 text-xs font-bold uppercase tracking-wider">Visionary Topic</label>
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-blue-600 rounded-2xl blur opacity-20 group-focus-within:opacity-100 transition duration-500"></div>
                <input
                  type="text"
                  placeholder="e.g. The lost city of Atlantis..."
                  className="relative w-full px-6 py-5 bg-zinc-900/50 rounded-2xl text-lg text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all border border-white/5"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-zinc-500 ml-1 text-xs font-bold uppercase tracking-wider">Film Duration</label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="w-full bg-zinc-900/50 border-white/5 h-16 rounded-2xl text-white text-lg px-6">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-purple-400" />
                    <SelectValue placeholder="Select duration" />
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="60" className="py-3 text-lg">1 Minute Documentary</SelectItem>
                  <SelectItem value="300" className="py-3 text-lg">5 Minute Short Film</SelectItem>
                  <SelectItem value="600" className="py-3 text-lg">10 Minute Featurette</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <button
              type="submit"
              disabled={createProject.isPending || !topic.trim()}
              className="w-full py-5 mt-4 rounded-2xl font-bold text-xl text-white shadow-2xl shadow-purple-900/20 hover:shadow-purple-900/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 bg-gradient-to-r from-purple-600 to-blue-600 relative overflow-hidden group"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                {createProject.isPending ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Directing...
                  </>
                ) : (
                  <>
                    Direct Film
                    <Sparkles className="w-6 h-6 group-hover:animate-pulse" />
                  </>
                )}
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
