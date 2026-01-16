# ShortsAI - AI-Powered Documentary Video Generator

## Overview

ShortsAI is an AI-powered documentary video generation platform. Users provide a topic and duration, and the system generates a full documentary with AI-written scripts, AI-generated images for each scene, and a slideshow-style video player. The application uses a React frontend with Express backend, PostgreSQL database via Drizzle ORM, and OpenAI APIs through Replit AI Integrations for content generation.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight router)
- **State Management**: TanStack React Query for server state with automatic polling for generation status
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style variant)
- **Animations**: Framer Motion for page transitions and video player effects
- **Build Tool**: Vite with custom plugins for Replit integration

The frontend follows a pages/components structure under `client/src/`. Key pages include Home (project list + creation) and ProjectDetail (video player with scene slideshow). The video player implements auto-advancing scenes with progress indicators.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between client/server)
- **API Pattern**: REST endpoints defined in `shared/routes.ts` with Zod validation

The backend handles project CRUD operations and orchestrates AI content generation. When a project is created, background generation is triggered that:
1. Generates a documentary script via OpenAI
2. Creates AI images for each scene using `gpt-image-1` model
3. Stores scene data with image URLs in the database

### Replit AI Integrations
Located in `server/replit_integrations/`:
- **Chat**: Conversation management with OpenAI streaming
- **Image**: Image generation using `gpt-image-1` via Replit's OpenAI proxy
- **Batch**: Utility for rate-limited concurrent API calls

These integrations use environment variables `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` for API access.

### Data Model
- **Projects**: Store topic, status (pending/generating/completed/error), script JSON, duration
- **Scenes**: Store image URL, caption, order, duration, linked to project via foreign key

### Key Design Decisions
1. **Shared Schema**: Database schema and API route definitions are shared between frontend and backend for type safety
2. **Polling for Status**: Frontend polls every 2 seconds during generation to show real-time progress
3. **Background Generation**: Video generation happens asynchronously after project creation returns immediately
4. **Static Image Serving**: Generated images are saved to `client/public/generated_images/` and served statically

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Schema management and type-safe queries
- **connect-pg-simple**: Session storage (available but not actively used for auth)

### AI Services
- **OpenAI API** (via Replit AI Integrations):
  - Text generation for documentary scripts
  - Image generation using `gpt-image-1` model
  - Environment variables: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### Frontend Libraries
- **shadcn/ui**: Full component library with Radix UI primitives
- **TanStack React Query**: Data fetching and caching
- **Framer Motion**: Animations
- **date-fns**: Date formatting

### Build & Development
- **Vite**: Frontend bundler with HMR
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development