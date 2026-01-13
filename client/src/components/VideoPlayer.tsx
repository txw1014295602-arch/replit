import { useState, useEffect } from "react";
import { type Scene } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, ChevronLeft, ChevronRight, Share2, Maximize2 } from "lucide-react";

interface VideoPlayerProps {
  scenes: Scene[];
}

export function VideoPlayer({ scenes }: VideoPlayerProps) {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const DURATION_PER_SLIDE = 5000; // 5 seconds
  const currentScene = scenes[currentSceneIndex];

  // Auto-advance logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    let progressInterval: NodeJS.Timeout;

    if (isPlaying) {
      const startTime = Date.now();
      
      progressInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const newProgress = Math.min((elapsed / DURATION_PER_SLIDE) * 100, 100);
        setProgress(newProgress);
      }, 50);

      interval = setInterval(() => {
        handleNext();
      }, DURATION_PER_SLIDE);
    }

    return () => {
      clearInterval(interval);
      clearInterval(progressInterval);
    };
  }, [isPlaying, currentSceneIndex]);

  // Reset progress when slide changes
  useEffect(() => {
    setProgress(0);
  }, [currentSceneIndex]);

  const handleNext = () => {
    setCurrentSceneIndex((prev) => (prev + 1) % scenes.length);
  };

  const handlePrev = () => {
    setCurrentSceneIndex((prev) => (prev - 1 + scenes.length) % scenes.length);
  };

  const togglePlay = () => setIsPlaying(!isPlaying);

  if (!scenes.length) return null;

  return (
    <div className="relative aspect-[9/16] w-full max-w-sm mx-auto bg-black rounded-[32px] overflow-hidden shadow-2xl border-4 border-zinc-900 ring-1 ring-white/10 group">
      
      {/* Main Image Slideshow */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSceneIndex}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0 w-full h-full"
        >
          {currentScene.imageUrl ? (
            <img
              src={currentScene.imageUrl}
              alt={currentScene.caption}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-600">
              No Image
            </div>
          )}
          {/* Gradient overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Progress Bar at Top */}
      <div className="absolute top-0 left-0 right-0 flex gap-1 p-2 z-20">
        {scenes.map((_, idx) => (
          <div key={idx} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
            <div 
              className={`h-full bg-white transition-all duration-75 ease-linear ${
                idx < currentSceneIndex ? 'w-full' : idx === currentSceneIndex ? '' : 'w-0'
              }`}
              style={{ width: idx === currentSceneIndex ? `${progress}%` : undefined }}
            />
          </div>
        ))}
      </div>

      {/* Controls Overlay (Hover or touch) */}
      <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/10">
        <button
          onClick={togglePlay}
          className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/30 transition-all hover:scale-110"
        >
          {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
        </button>
      </div>

      {/* Navigation Areas (Invisible tap zones) */}
      <div className="absolute inset-y-0 left-0 w-1/3 z-0" onClick={handlePrev} />
      <div className="absolute inset-y-0 right-0 w-1/3 z-0" onClick={handleNext} />

      {/* Captions & Info */}
      <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
        <motion.div
          key={`text-${currentSceneIndex}`}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="space-y-3"
        >
          <div className="inline-block px-3 py-1 bg-black/50 backdrop-blur-md rounded-lg border border-white/10 text-xs font-medium text-white/80">
            Scene {currentScene.order + 1} of {scenes.length}
          </div>
          
          <p className="text-xl md:text-2xl font-bold text-white leading-tight drop-shadow-md font-display">
            {currentScene.caption}
          </p>
        </motion.div>

        {/* Action Bar */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10">
           <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500" />
             <span className="text-sm font-medium text-white">AI Creator</span>
           </div>
           
           <div className="flex gap-2">
             <button className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
               <Share2 className="w-5 h-5" />
             </button>
             <button className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
               <Maximize2 className="w-5 h-5" />
             </button>
           </div>
        </div>
      </div>
    </div>
  );
}
