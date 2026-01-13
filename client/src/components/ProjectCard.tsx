import { Link } from "wouter";
import { type Project } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { Play, Clock, AlertCircle, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

interface ProjectCardProps {
  project: Project;
  index: number;
}

export function ProjectCard({ project, index }: ProjectCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/20 text-green-400 border-green-500/20";
      case "error": return "bg-red-500/20 text-red-400 border-red-500/20";
      default: return "bg-yellow-500/20 text-yellow-400 border-yellow-500/20";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <Play className="w-3 h-3 fill-current" />;
      case "error": return <AlertCircle className="w-3 h-3" />;
      default: return <Loader2 className="w-3 h-3 animate-spin" />;
    }
  };

  const getStatusText = (status: string) => {
    if (status.startsWith("generating")) return "Generating...";
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Link href={`/project/${project.id}`} className="block group">
        <div className="glass-card rounded-2xl p-5 hover:bg-zinc-800/60 transition-all duration-300 hover:scale-[1.02] border border-white/5 hover:border-purple-500/30">
          <div className="flex justify-between items-start mb-4">
            <div className={`
              inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border
              ${getStatusColor(project.status)}
            `}>
              {getStatusIcon(project.status)}
              {getStatusText(project.status)}
            </div>
            
            <div className="flex items-center gap-1 text-xs text-zinc-500">
              <Clock className="w-3 h-3" />
              {formatDistanceToNow(new Date(project.createdAt || new Date()), { addSuffix: true })}
            </div>
          </div>
          
          <h3 className="text-lg font-bold text-white line-clamp-2 mb-2 group-hover:text-purple-400 transition-colors">
            {project.topic}
          </h3>
          
          <div className="flex items-center text-xs text-zinc-500 font-medium">
            Tap to view details
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
