import type { ToolListing } from "@/lib/types";

export const FALLBACK_TOOLS: ToolListing[] = [
  {
    id: "fallback-chatgpt",
    name: "ChatGPT",
    slug: "chatgpt",
    description: "OpenAI's conversational assistant for writing, analysis, coding, and research workflows.",
    website_url: "https://chatgpt.com",
    category: "AI Chatbots",
    is_featured: true,
    is_verified: true,
    features: ["Conversational AI", "Writing assistance", "Code and data analysis"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-claude",
    name: "Claude",
    slug: "claude",
    description: "Anthropic's assistant for conversations, document analysis, writing, and software tasks.",
    website_url: "https://claude.ai",
    category: "AI Chatbots",
    is_featured: true,
    is_verified: true,
    features: ["Conversational AI", "Document analysis", "Code assistance"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-gemini",
    name: "Gemini",
    slug: "gemini",
    description: "Google's multimodal AI assistant for questions, writing, image understanding, and productivity.",
    website_url: "https://gemini.google.com",
    category: "AI Chatbots",
    is_featured: true,
    is_verified: true,
    features: ["Multimodal assistant", "Writing assistance", "Workspace integrations"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-copilot",
    name: "GitHub Copilot",
    slug: "github-copilot",
    description: "An AI coding assistant for code completion, chat, review, and software development workflows.",
    website_url: "https://github.com/features/copilot",
    category: "AI Coding",
    is_featured: true,
    is_verified: true,
    features: ["Code completion", "Code chat", "Development workflow assistance"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-hugging-face",
    name: "Hugging Face",
    slug: "hugging-face",
    description: "An open model and dataset platform for discovering, evaluating, and sharing machine learning work.",
    website_url: "https://huggingface.co",
    category: "AI Research",
    is_featured: false,
    is_verified: true,
    features: ["Model discovery", "Datasets", "Open-source collaboration"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-perplexity",
    name: "Perplexity",
    slug: "perplexity",
    description: "An answer engine that searches the web and provides cited responses with source links.",
    website_url: "https://www.perplexity.ai",
    category: "AI Research",
    is_featured: false,
    is_verified: true,
    features: ["Web search", "Cited answers", "Follow-up research"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-midjourney",
    name: "Midjourney",
    slug: "midjourney",
    description: "A generative image platform for creating and exploring visual concepts.",
    website_url: "https://www.midjourney.com",
    category: "AI Image Generation",
    is_featured: false,
    is_verified: true,
    features: ["Image generation", "Visual exploration", "Image editing"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-runway",
    name: "Runway",
    slug: "runway",
    description: "A creative AI platform for video generation, editing, and media production.",
    website_url: "https://runwayml.com",
    category: "AI Video Generation",
    is_featured: false,
    is_verified: true,
    features: ["Video generation", "Video editing", "Creative production"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-meta-ai",
    name: "Meta AI",
    slug: "meta-ai",
    description: "Meta's AI assistant for questions, creative tasks, and conversations across Meta products.",
    website_url: "https://ai.meta.com",
    category: "AI Chatbots",
    is_featured: false,
    is_verified: true,
    features: ["AI assistant", "Image generation", "Meta product integration"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-microsoft-copilot",
    name: "Microsoft Copilot",
    slug: "microsoft-copilot",
    description: "Microsoft's AI assistant for web answers, writing, and productivity across Microsoft products.",
    website_url: "https://copilot.com",
    category: "AI Chatbots",
    is_featured: false,
    is_verified: true,
    features: ["Conversational assistant", "Web answers", "Microsoft product integration"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-cursor",
    name: "Cursor",
    slug: "cursor",
    description: "An AI coding environment designed for understanding and editing software projects.",
    website_url: "https://cursor.com",
    category: "AI Coding",
    is_featured: false,
    is_verified: true,
    features: ["Code generation", "Codebase context", "Agentic coding"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-grammarly",
    name: "Grammarly",
    slug: "grammarly",
    description: "An AI communication assistant for improving clarity and writing across apps.",
    website_url: "https://www.grammarly.com/ai",
    category: "AI Writing",
    is_featured: false,
    is_verified: true,
    features: ["Writing assistance", "Text revision", "Communication support"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-adobe-firefly",
    name: "Adobe Firefly",
    slug: "adobe-firefly",
    description: "Adobe's creative AI studio for generating and editing images, video, audio, and other content.",
    website_url: "https://firefly.adobe.com",
    category: "AI Image Generation",
    is_featured: false,
    is_verified: true,
    features: ["Image generation", "Video generation", "Audio generation"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-pika",
    name: "Pika",
    slug: "pika",
    description: "A creative AI platform for generating and editing video, images, and audio.",
    website_url: "https://pika.art",
    category: "AI Video Generation",
    is_featured: false,
    is_verified: true,
    features: ["Video generation", "Image creation", "Audio tools"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-elevenlabs",
    name: "ElevenLabs",
    slug: "elevenlabs",
    description: "A voice AI platform for speech generation and voice-focused AI applications.",
    website_url: "https://elevenlabs.io",
    category: "AI Audio",
    is_featured: false,
    is_verified: true,
    features: ["Speech generation", "Voice tools", "Voice agents"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-suno",
    name: "Suno",
    slug: "suno",
    description: "An AI music platform for creating songs from ideas and prompts.",
    website_url: "https://suno.com",
    category: "AI Audio",
    is_featured: false,
    is_verified: true,
    features: ["Music generation", "Song creation", "Music editing"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-notion-ai",
    name: "Notion AI",
    slug: "notion-ai",
    description: "AI features in Notion for finding information, writing, and working with team knowledge.",
    website_url: "https://www.notion.com/product/ai",
    category: "AI Productivity",
    is_featured: false,
    is_verified: true,
    features: ["Knowledge search", "Writing assistance", "Workspace tasks"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-zapier-ai",
    name: "Zapier AI",
    slug: "zapier-ai",
    description: "AI features for building automated workflows across connected apps.",
    website_url: "https://zapier.com/ai",
    category: "AI Automation",
    is_featured: false,
    is_verified: true,
    features: ["Workflow automation", "AI agents", "App integrations"],
    pricing_model: "unknown"
  },
  {
    id: "fallback-n8n",
    name: "n8n",
    slug: "n8n",
    description: "A workflow automation platform with tools for building AI agent and model-powered workflows.",
    website_url: "https://n8n.io/ai-agents/",
    category: "AI Agents",
    is_featured: false,
    is_verified: true,
    features: ["Workflow automation", "AI agents", "Model integrations"],
    pricing_model: "unknown"
  }
];

export function filterFallbackTools(search?: string, category?: string) {
  const searchTerms = search?.trim().toLocaleLowerCase("en").split(/\s+/).filter(Boolean) || [];
  const normalizedCategory = category?.trim().toLocaleLowerCase("en") || "";
  return FALLBACK_TOOLS.filter((tool) => {
    const text = [tool.name, tool.description, tool.category, ...(tool.features || [])]
      .filter(Boolean).join(" ").toLocaleLowerCase("en");
    const matchesSearch = searchTerms.every((term) => text.includes(term));
    const matchesCategory = !normalizedCategory ||
      tool.category?.toLocaleLowerCase("en") === normalizedCategory;
    return matchesSearch && matchesCategory;
  });
}
