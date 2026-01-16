import { useRoute, Link } from "wouter";
import { useProject } from "@/hooks/use-projects";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ChevronLeft, Loader2, Wand2, Image as ImageIcon, CheckCircle2, AlertCircle, Film } from "lucide-react";
import { motion } from "framer-motion";

export default function ProjectDetail() {
  const [, params] = useRoute("/project/:id");
  const projectId = parseInt(params?.id || "0");
  const { data: project, isLoading, error } = useProject(projectId);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-black">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-black gap-4">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <h2 className="text-xl font-bold text-white">Project not found</h2>
        <Link href="/" className="text-purple-400 hover:text-purple-300 underline">
          Back to Home
        </Link>
      </div>
    );
  }

  const isPending = project.status === "pending" || project.status.startsWith("generating");

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 p-4 md:p-6 flex items-center justify-between pointer-events-none">
        <Link href="/" className="pointer-events-auto">
          <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md hover:bg-white/20 transition-all border border-white/10 text-sm font-medium">
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
        </Link>
        <div className="text-sm font-medium text-white/50 px-4 py-2 rounded-full bg-black/20 backdrop-blur-md border border-white/5">
          {isPending ? "Directing..." : "Cinematic Preview"}
        </div>
      </nav>

      {/* Main Content */}
      <main className="h-full min-h-screen flex flex-col items-center justify-center p-4 pt-20">
        
        {isPending ? (
          <GenerationStatus status={project.status} />
        ) : project.status === "error" ? (
          <div className="text-center space-y-4 max-w-md mx-auto p-8 rounded-2xl bg-zinc-900/50 border border-red-500/20">
             <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
             <h3 className="text-xl font-bold">Generation Failed</h3>
             <p className="text-zinc-400">Something went wrong while creating your video. Please try creating a new project.</p>
             <Link href="/">
               <button className="mt-4 px-6 py-3 bg-white text-black rounded-xl font-bold hover:bg-zinc-200 transition-colors">
                 Try Again
               </button>
             </Link>
          </div>
        ) : (
          <div className="w-full max-w-4xl mx-auto animate-in fade-in duration-700 slide-in-from-bottom-8">
            <div className="mb-8 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-400 text-xs font-bold uppercase tracking-wider mb-4 border border-purple-500/30">
                <Film className="w-3 h-3" />
                AI Generated Documentary
              </div>
              <h1 className="text-3xl md:text-5xl font-display font-bold mb-4 tracking-tight">
                {project.topic}
              </h1>
              <div className="flex items-center justify-center gap-6 text-zinc-500 text-sm font-medium">
                <span>Duration: {Math.floor((project.duration || 0) / 60)}m {(project.duration || 0) % 60}s</span>
                <span>•</span>
                <span>Scenes: {project.scenes?.length || 0}</span>
              </div>
            </div>
            
            <div className="relative group rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-zinc-950">
              <VideoPlayer scenes={project.scenes} />
            </div>
          </div>
        )}
      </main>

      {/* Ambient background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-black" />
        <div className="absolute top-0 left-1/4 w-1/2 h-1/2 bg-purple-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-1/2 h-1/2 bg-blue-600/10 blur-[120px] rounded-full animate-pulse-slow" />
      </div>
    </div>
  );
}

function GenerationStatus({ status }: { status: string }) {
  const steps = [
    { id: "pending", label: "Analyzing Topic & Researching", icon: Wand2 },
    { id: "generating_script", label: "Writing Narrative Script", icon: Film },
    { id: "generating_visuals", label: "Painting Cinematic Scenes", icon: ImageIcon },
    { id: "completed", label: "Final Mastering", icon: CheckCircle2 },
  ];

  const currentStepIndex = (() => {
    if (status === "pending") return 0;
    if (status === "generating_script") return 1;
    if (status === "generating_visuals") return 2;
    return 3;
  })();

  return (
    <div className="w-full max-w-md mx-auto p-8">
      <div className="text-center mb-12">
        <div className="relative inline-block mb-8">
          <div className="absolute inset-0 bg-purple-500 blur-[60px] opacity-30 animate-pulse" />
          <div className="relative z-10 w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center shadow-lg">
            <Loader2 className="w-10 h-10 text-white animate-spin" />
          </div>
        </div>
        <h2 className="text-3xl font-bold mb-3 tracking-tight">Directing Your Film</h2>
        <p className="text-zinc-400 text-lg leading-relaxed">
          Our AI is synthesizing a custom documentary based on your request. This deep generation takes time.
        </p>
      </div>

      <div className="space-y-4">
        {steps.map((step, idx) => {
          const isActive = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;
          const Icon = step.icon;

          return (
            <motion.div 
              key={step.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`flex items-center gap-4 p-5 rounded-2xl transition-all duration-500 border ${
                isActive ? "bg-white/10 border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.15)]" : "bg-white/5 border-transparent"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-500 ${
                isActive ? "bg-purple-500 text-white" : 
                isCompleted ? "bg-green-500/20 text-green-500" : "bg-zinc-800 text-zinc-600"
              }`}>
                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <Icon className={`w-6 h-6 ${isActive ? 'animate-pulse' : ''}`} />}
              </div>
              <div className="flex-1">
                <span className={`font-semibold tracking-wide ${
                  isActive ? "text-white" : 
                  isCompleted ? "text-zinc-300" : "text-zinc-600"
                }`}>
                  {step.label}
                </span>
              </div>
              {isActive && (
                <div className="flex gap-1">
                  <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                  <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                  <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
