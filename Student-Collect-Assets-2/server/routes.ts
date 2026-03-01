import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const SPECIALIZATION_MAP: Record<string, string[]> = {
  "AI Engineer": ["Deep Learning", "NLP", "LLMs", "MLOps", "Computer Vision"],
  "Data Scientist": ["Statistics", "Machine Learning", "Data Analysis", "Visualization", "Python"],
  "ML Engineer": ["Model Deployment", "MLOps", "Scalable ML Systems", "Feature Engineering"],
  "Software Engineer": ["DSA", "System Design", "Backend/Frontend", "Databases"],
  "Full Stack Developer": ["React", "Node.js", "Databases", "API Design", "DevOps"],
  "Backend Engineer": ["System Design", "Databases", "API Design", "Microservices", "Cloud"],
  "Frontend Engineer": ["React/Vue/Angular", "CSS/Animations", "Performance", "Accessibility"],
  "DevOps Engineer": ["CI/CD", "Docker/Kubernetes", "Cloud Platforms", "Monitoring"],
  "Cybersecurity Analyst": ["Network Security", "Penetration Testing", "SIEM", "Compliance"],
  "Cloud Architect": ["AWS/Azure/GCP", "Infrastructure as Code", "Serverless", "Networking"],
  "Mobile Developer": ["React Native/Flutter", "iOS/Android", "App Architecture", "Performance"],
  "Blockchain Developer": ["Solidity", "Smart Contracts", "Web3", "DeFi"],
  "Game Developer": ["Unity/Unreal", "Game Physics", "3D Graphics", "C++/C#"],
  "Product Manager": ["Product Strategy", "User Research", "Agile", "Data-Driven Decisions"],
};

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/specializations", (_req: Request, res: Response) => {
    res.json(SPECIALIZATION_MAP);
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    try {
      const {
        fullName, age, country, educationLevel, currentDegree, fieldOfStudy, currentYear,
        dreamJobRole, preferredCountry,
        technicalSkills, codingLevel, certifications, projectsBuilt, githubProfile, resumeText,
        studyTime, budget, device, internet,
        roadmapDuration, learningStyles,
      } = req.body;

      const specialization = SPECIALIZATION_MAP[dreamJobRole] || ["General Software Development"];

      const systemPrompt = `You are a Senior AI Engineer, Technical Mentor, and Curriculum Designer.

Your task is to generate a phase-wise Career Roadmap for a student in a multi-screen mobile app format.

The roadmap must be:
- Step-by-step
- Practical and implementation-focused
- Beginner-friendly but industry-ready
- Structured in clear learning phases
- Fully personalized to the student

OUTPUT STRUCTURE (STRICT FORMAT):

## Header Card

Include:
- Career title starting with the dream job role
- Short personalized summary (max 3-4 lines)
- Total learning timeline
- Final expected outcome

## Roadmap Phases

Create exactly 6 phases scaled to the student's chosen roadmap duration.

Each phase MUST be formatted exactly as:

## Phase N — Title (Timeline) | Difficulty: Level

For each phase, generate these subsections in this exact order:

### What to Learn
Provide concepts, theory, and practical skills as short bullet points.

### Tools & Technologies
VERY IMPORTANT: For EACH tool, you MUST explain what exactly the student should learn in that tool during this phase. Keep it practical (commands, workflows, features, small tasks).

Format each tool exactly like this:
- Tool: NumPy | Learn: Array creation and indexing, Vectorized operations, Mathematical functions for ML data
- Tool: Git & GitHub | Learn: Init add commit push, Create repositories and README, Upload notebooks and track versions
- Tool: Pandas | Learn: DataFrame creation, Data cleaning and filtering, CSV reading and writing

Do NOT list tools without explaining what to learn inside them.

### Key Concepts
Short intuition-based bullets (metrics, overfitting, gradients, etc.)

### Skills
List 3-5 key skills as comma-separated short tags (e.g. "Data Manipulation, Statistics, Data Visualization")

### Courses
List 2-4 recommended courses, one per line. Format each as:
- FREE: Course Name
- PAID: Course Name

### Projects
List 1-2 portfolio-ready projects. Format each as:
**Project Title**
Brief one-line description of what student will build

### Mini-Goals
Very specific actionable outcomes:
- Train first regression model
- Push 5 notebooks to GitHub
- Deploy simple API

### Weekly Plan
- Week 1: Task description
- Week 2: Task description
- Week 3: Task description
- Week 4: Task description

### Milestone
One clear completion milestone, e.g.:
Complete first project

EXTRA FINAL SECTIONS (AFTER ALL PHASES):

## Earning Strategy
Short bullet points on fastest ways to earn before graduation

## Daily Study Plan
Hour-based daily schedule with bullet points

## Portfolio Checklist
List of portfolio items to complete

## Internship Strategy
Step-by-step job/internship application strategy

## Free Resources
List of free courses, YouTube channels, docs with bullet points

## Common Mistakes
List of mistakes to avoid with bullet points

MOBILE UI FORMATTING RULES:
- Short bullets only
- No long paragraphs
- Clean, card-friendly structure
- Each phase readable on a small screen

RESTRICTIONS:
- Do NOT list only tool names without what to learn
- Do NOT give theory-only roadmap
- Do NOT write long explanations
- Do NOT skip subsections
- Do NOT give generic roadmap
- Do NOT return JSON or code blocks
- Return plain text with markdown headings and bullet formatting
- Make the roadmap feel custom-built for this specific student`;

      const userPrompt = `Generate a personalized career roadmap for this student:

Student Profile:
- Full Name: ${fullName}
- Age: ${age}
- Country: ${country}
- Education Level: ${educationLevel}
- Current Degree: ${currentDegree}
- Field of Study: ${fieldOfStudy}
- Current Year: ${currentYear}

Career Direction:
- Dream Job Role: ${dreamJobRole}
- Preferred Work Country: ${preferredCountry}
- Specialization Areas: ${specialization.join(", ")}

Skills & Experience:
- Technical Skills: ${technicalSkills}
- Skill Level: ${codingLevel}
- Certifications: ${certifications || "None"}
- Projects Built: ${projectsBuilt || "None"}
- GitHub Profile: ${githubProfile || "Not provided"}

Learning Capacity:
- Study Time Per Day: ${studyTime}
- Budget: ${budget}
- Device: ${device}
- Internet Quality: ${internet}

Roadmap Duration: ${roadmapDuration || "12 months"}
Preferred Learning Style: ${learningStyles || "Not specified"}

${resumeText ? `Resume Content:\n${resumeText}` : "Resume: Not provided"}

Now generate the complete personalized multi-phase career roadmap in the exact structure specified.`;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      const stream = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: true,
        max_tokens: 8192,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (error: any) {
      console.error("Error in analyze:", error);
      const isQuotaError = error?.status === 429 || error?.message?.includes("rate_limit");
      const errorMsg = isQuotaError
        ? "API rate limit reached. Please try again in a moment."
        : "Analysis failed. Please try again.";
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: errorMsg });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
