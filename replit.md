# ShortsAI - AI Video Generation Platform

## Overview

ShortsAI is a full-stack web application that generates AI-powered videos from text topics. Users enter a topic and desired duration, and the system uses OpenAI's APIs to generate a script, create video segments using Sora, and concatenate them into a final video. The application features a modern React frontend with a polished dark theme optimized for a TikTok-style mobile experience.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, bundled with Vite
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state with automatic polling for status updates
- **UI Components**: Shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom dark theme using CSS variables
- **Animations**: Framer Motion for smooth transitions and page animations
- **Fonts**: Outfit (display) and Plus Jakarta Sans (body)

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript compiled with TSX for development, esbuild for production
- **API Design**: RESTful endpoints defined in shared routes with Zod validation
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Build Process**: Custom build script that bundles client with Vite and server with esbuild

### Data Storage
- **Database**: PostgreSQL accessed via Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Core Tables**:
  - `projects`: Stores video generation requests with topic, status, script, and final video URL
  - `scenes`: Individual video segments linked to projects with order, caption, and video URLs
  - `conversations` and `messages`: Chat functionality tables

### Key Design Patterns
- **Shared Types**: Schema and route definitions in `/shared` folder are used by both frontend and backend
- **Path Aliases**: `@/` maps to client source, `@shared/` maps to shared modules
- **API Response Validation**: Zod schemas validate both request inputs and response shapes
- **Polling Strategy**: Frontend polls pending/generating projects every 2 seconds for real-time status updates

### Video Generation Workflow
1. User submits topic and duration
2. Backend generates script using OpenAI chat completions
3. Individual 12-second video segments created using Sora (OpenAI video API)
4. Segments concatenated using ffmpeg into final video
5. Status updates tracked through database and polled by frontend

## External Dependencies

### AI Services (via Replit AI Integrations)
- **OpenAI API**: Used for chat completions (script generation), image generation (gpt-image-1), and video generation (Sora/sora-2)
- **Environment Variables**: `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` for Replit proxy, standard `OPENAI_API_KEY` for direct access

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Session Storage**: `connect-pg-simple` for session persistence

### Media Processing
- **ffmpeg**: System dependency for video concatenation (must be available in PATH)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migration tools
- `@tanstack/react-query`: Server state management
- `framer-motion`: Animation library
- `date-fns`: Date formatting
- `zod`: Runtime type validation
- `p-limit` / `p-retry`: Batch processing utilities for rate-limited API calls