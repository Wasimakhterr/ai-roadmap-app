# CareerAI - Replit Agent Guide

## Overview

CareerAI is an AI-powered career counseling application built as a cross-platform Expo React Native app with an Express backend. Students fill out a multi-step form with their academic background, career goals, coding experience, and optional resume/GitHub info. The backend sends this data to a Google Gemini-powered analysis engine that returns a personalized plain-text career roadmap.

The app has four main screens: Home (landing), Form (multi-step questionnaire), Results (AI roadmap display), and History (saved past analyses). Analysis results are stored client-side via AsyncStorage.

### AI Analysis Output (Plain-Text Roadmap)
The AI generates a plain-text roadmap (NOT JSON) with emojis, bullet formatting, and numbered phases. The output includes:
- Career title header (e.g., "🚀 AI Engineer Roadmap (Beginner → Job Ready)")
- Numbered phases with timelines scaled to the student's chosen duration
- For each phase: what to learn, tools, key concepts, mini-goals, real-world projects
- After phases, these required sections:
  - 💰 Fastest Path to Earn Before Graduation
  - 📅 Simple Daily Study Plan
  - 📚 Best Free Resources (courses + YouTube + docs)
  - 🧠 Skills Student Must Master
  - 🚀 Portfolio Projects to Become Job-Ready
  - 🎯 Internship/Job Application Strategy

The results page parses the plain text into visual blocks (title cards, phase cards, section cards) with color-coded cards, bullet points, and numbered lists. It also includes a share button to share the roadmap text.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo React Native)

- **Framework**: Expo SDK 54 with expo-router for file-based routing
- **Navigation**: Stack-based navigation with 4 screens: `index` (home), `form`, `results`, `history`
- **State Management**: TanStack React Query for server state, React useState for local state
- **Styling**: React Native StyleSheet with a custom color theme defined in `constants/colors.ts`
- **Fonts**: Inter font family (400, 500, 600, 700 weights) via `@expo-google-fonts/inter`
- **Animations**: react-native-reanimated for enter/exit animations
- **Local Storage**: AsyncStorage for persisting career analyses on-device (no server-side persistence for user analyses)
- **Keyboard Handling**: react-native-keyboard-controller with a custom `KeyboardAwareScrollViewCompat` component that falls back to regular ScrollView on web
- **Error Handling**: Class-based ErrorBoundary component wrapping the entire app
- **Platform Support**: iOS, Android, and Web. Platform-specific inset handling for web vs native

### Backend (Express Server)

- **Runtime**: Node.js with Express 5, written in TypeScript (compiled via tsx for dev, esbuild for prod)
- **Port**: Runs on port 5000 (configured in `server/index.ts`)
- **API Routes**: Registered in `server/routes.ts`
  - `GET /api/specializations` — Returns mapping of dream jobs to specialization areas
  - `POST /api/analyze` — Main endpoint that sends student data to OpenAI and returns structured career analysis
- **CORS**: Dynamic CORS handling based on Replit environment variables, also allows localhost origins for Expo web dev
- **Static Serving**: In production, serves Expo static web build; in dev, proxies to Expo Metro bundler

### AI Integration

- **Provider**: Groq API (OpenAI-compatible) via `openai` SDK
- **Model**: Uses Llama 3.3 70B Versatile (`llama-3.3-70b-versatile`) for career analysis with streaming
- **API Key**: Stored as `GROQ_API_KEY` secret
- **Prompt Design**: System prompt instructs AI to act as expert career counselor, returning structured plain-text roadmap with phases, projects, study plans, and career strategy
- **Specialization Mapping**: Server-side mapping from dream job roles to relevant skill areas (e.g., "AI Engineer" → Deep Learning, NLP, LLMs, MLOps)

### Data Layer

- **Database Schema**: Drizzle ORM with PostgreSQL dialect
  - `users` table in `shared/schema.ts` (id, username, password) — basic user schema, currently using in-memory storage via `MemStorage` class
  - `conversations` and `messages` tables in `shared/models/chat.ts` — for chat/conversation features (part of Replit integrations)
- **Current Storage**: `server/storage.ts` uses `MemStorage` (in-memory Map), not connected to PostgreSQL yet
- **Drizzle Config**: `drizzle.config.ts` is configured for PostgreSQL with `DATABASE_URL` env var
- **Schema Push**: Use `npm run db:push` to push schema to database

### Replit Integrations (Pre-built modules in `server/replit_integrations/`)

These are utility modules that may or may not be actively used:
- **Chat**: Conversation CRUD with database-backed storage
- **Audio**: Voice recording, speech-to-text, text-to-speech with OpenAI
- **Image**: Image generation using gpt-image-1
- **Batch**: Rate-limited batch processing with retries (p-limit, p-retry)

### Build & Deploy

- **Dev Mode**: Two processes — `expo:dev` for Metro bundler, `server:dev` for Express
- **Production Build**: `expo:static:build` creates static web bundle, `server:build` bundles server with esbuild, `server:prod` serves the built app
- **Environment Variables**: 
  - `DATABASE_URL` — PostgreSQL connection string
  - `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI API key
  - `AI_INTEGRATIONS_OPENAI_BASE_URL` — OpenAI base URL (Replit proxy)
  - `EXPO_PUBLIC_DOMAIN` — Public domain for API requests from client
  - `REPLIT_DEV_DOMAIN` / `REPLIT_DOMAINS` — For CORS configuration

### Path Aliases

- `@/*` maps to project root
- `@shared/*` maps to `./shared/*`

## External Dependencies

- **PostgreSQL**: Database (via `DATABASE_URL` env var), used with Drizzle ORM. Schema defined but currently using in-memory storage for users
- **OpenAI API**: Career analysis AI, accessed through Replit AI Integrations proxy (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`)
- **Expo**: React Native framework for cross-platform mobile/web development
- **TanStack React Query**: Server state caching and data fetching
- **Drizzle ORM + drizzle-zod**: Type-safe database ORM with Zod schema validation
- **AsyncStorage**: Client-side persistence for saved analyses (no account system)
- **p-limit / p-retry**: Rate limiting and retry logic for batch API operations