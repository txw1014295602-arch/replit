import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateProject } from "@/hooks/use-projects";
import { Loader2, Sparkles, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

export function CreateProjectDialog() {
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState(300); // Default 5 minutes (300 seconds)
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createProject = useCreateProject();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    try {
      const project = await createProject.mutateAsync({ topic, duration });
      toast({
        title: "Magic in progress! ✨",
        description: `Creating your ${Math.floor(duration / 60)}-minute AI video...`,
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
      <div className="glass-card rounded-3xl p-1 overflow-hidden">
        <div className="bg-zinc-900/90 rounded-[22px] p-6 sm:p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-600 mb-4 shadow-lg shadow-purple-500/20">
              <Video className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-display font-bold text-white mb-2">
              Create Magic
            </h2>
            <p className="text-zinc-400">
              Enter a topic and let AI generate a dynamic video for you.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl blur opacity-20 group-focus-within:opacity-100 transition duration-500"></div>
              <input
                type="text"
                placeholder="e.g. The secret history of coffee..."
                className="relative w-full px-6 py-4 bg-zinc-800 rounded-xl text-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all border border-zinc-700/50"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium text-zinc-300 block">
                Video Duration
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[60, 120, 180, 300, 600].map((seconds) => (
                  <button
                    key={seconds}
                    type="button"
                    onClick={() => setDuration(seconds)}
                    className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                      duration === seconds
                        ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg"
                        : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700/50"
                    }`}
                  >
                    {seconds / 60}min
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="flex items-center gap-2 text-sm text-zinc-500 hover:text-purple-400 transition-colors mx-auto"
              onClick={() => {
                const ideas = ["Why do cats purr?", "History of the Internet", "How Black Holes Work", "Top 5 Space Facts"];
                setTopic(ideas[Math.floor(Math.random() * ideas.length)]);
              }}
            >
              <Sparkles className="w-3 h-3" />
              Need an idea?
            </button>

            <button
              type="submit"
              disabled={createProject.isPending || !topic.trim()}
              className="w-full py-4 rounded-xl font-bold text-lg text-white shadow-xl shadow-purple-900/20 hover:shadow-purple-900/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 bg-gradient-to-r from-purple-600 to-pink-600 relative overflow-hidden group"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {createProject.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    Generate Video
                    <Sparkles className="w-5 h-5 group-hover:animate-pulse" />
                  </>
                )}
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
