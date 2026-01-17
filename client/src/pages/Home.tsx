import { useProjects } from "@/hooks/use-projects";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";
import { ProjectCard } from "@/components/ProjectCard";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

import { Link } from "wouter";
import { Settings, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { data: projects, isLoading } = useProjects();

  return (
    <div className="min-h-screen pb-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-zinc-950 to-black">
      {/* Header */}
      <header className="px-6 py-8 md:py-12 flex justify-between items-center max-w-4xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-display font-extrabold tracking-tight">
          <span className="text-white">Shorts</span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">AI</span>
        </h1>
        <Link href="/admin">
          <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white">
            <Settings className="w-6 h-6" />
          </Button>
        </Link>
      </header>

      <main className="container max-w-4xl mx-auto px-4">
        {/* Create Section */}
        <section className="mb-16">
          <CreateProjectDialog />
        </section>

        {/* Recent Projects */}
        <section>
          <div className="flex items-center justify-between mb-8 px-2">
            <h2 className="text-2xl font-display font-bold text-white">Recent Creations</h2>
            <span className="text-sm text-zinc-500 font-medium">
              {projects?.length || 0} projects
            </span>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
            </div>
          ) : projects?.length === 0 ? (
            <div className="text-center py-20 bg-zinc-900/30 rounded-3xl border border-dashed border-zinc-800">
              <p className="text-zinc-500 text-lg">No videos yet. Create your first one above!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects?.map((project, index) => (
                <ProjectCard key={project.id} project={project} index={index} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Decorative background elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-600/10 rounded-full blur-[100px]" />
      </div>
    </div>
  );
}
