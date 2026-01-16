import { useRoute, Link } from "wouter";
import { useProject } from "@/hooks/use-projects";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ChevronLeft, Loader2, Wand2, Image as ImageIcon, CheckCircle2, AlertCircle } from "lucide-react";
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
          {isPending ? "Generating..." : "Ready to watch"}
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
          <div className="w-full max-w-lg mx-auto animate-in fade-in duration-700 slide-in-from-bottom-8">
            <div className="mb-6 text-center">
              <h1 className="text-2xl md:text-3xl font-display font-bold mb-2">
                {project.topic}
              </h1>
              <p className="text-zinc-400 text-sm">Generated just for you</p>
            </div>
            
            <VideoPlayer project={project} scenes={project.scenes} />
          </div>
        )}
      </main>

      {/* Ambient background */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
    </div>
  );
}

function GenerationStatus({ status }: { status: string }) {
  const steps = [
    { id: "pending", label: "Analyzing Topic", icon: Wand2 },
    { id: "generating_script", label: "Writing Script", icon: Loader2 },
    { id: "generating_videos", label: "Generating Video Segments", icon: ImageIcon },
    { id: "concatenating", label: "Assembling Final Video", icon: Loader2 },
    { id: "completed", label: "Finalizing", icon: CheckCircle2 },
  ];

  const currentStepIndex = (() => {
    if (status === "pending") return 0;
    if (status === "generating_script") return 1;
    if (status === "generating_videos") return 2;
    if (status === "concatenating") return 3;
    return 4;
  })();

  return (
    <div className="w-full max-w-md mx-auto p-8">
      <div className="text-center mb-12">
        <div className="relative inline-block">
          <div className="absolute inset-0 bg-purple-500 blur-[40px] opacity-20 animate-pulse" />
          <Loader2 className="w-16 h-16 text-purple-500 animate-spin relative z-10" />
        </div>
        <h2 className="text-2xl font-bold mt-6 mb-2">Creating Magic</h2>
        <p className="text-zinc-400">Please wait while our AI directs your video...</p>
      </div>

      <div className="space-y-6">
        {steps.map((step, idx) => {
          const isActive = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;
          const Icon = step.icon;

          return (
            <motion.div 
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`flex items-center gap-4 p-4 rounded-xl transition-colors duration-500 ${
                isActive ? "bg-white/10 border border-purple-500/50" : "bg-transparent border border-transparent"
              }`}
            >
              <div className={`p-2 rounded-lg ${
                isActive ? "bg-purple-500 text-white" : 
                isCompleted ? "bg-green-500/20 text-green-500" : "bg-zinc-800 text-zinc-600"
              }`}>
                {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className={`w-5 h-5 ${isActive ? 'animate-spin' : ''}`} />}
              </div>
              <div className="flex-1">
                <span className={`font-medium ${
                  isActive ? "text-white" : 
                  isCompleted ? "text-zinc-300" : "text-zinc-600"
                }`}>
                  {step.label}
                </span>
              </div>
              {isActive && (
                <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
