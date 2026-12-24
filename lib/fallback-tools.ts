import type { ToolListing } from "@/lib/types";

export const FALLBACK_TOOLS: ToolListing[] = [
  {
    id: "fallback-chatgpt",
    name: "ChatGPT",
    slug: "chatgpt",
    description: "OpenAI's conversational assistant for writing, analysis, coding, and research workflows.",
    website_url: "https://chatgpt.com",
    category: "Assistants",
    is_featured: true,
    is_verified: true
  },
  {
    id: "fallback-claude",
    name: "Claude",
    slug: "claude",
    description: "Anthropic's assistant for conversations, document analysis, writing, and software tasks.",
    website_url: "https://claude.ai",
    category: "Assistants",
    is_featured: true,
    is_verified: true
  },
  {
    id: "fallback-gemini",
    name: "Gemini",
    slug: "gemini",
    description: "Google's multimodal AI assistant for questions, writing, image understanding, and productivity.",
    website_url: "https://gemini.google.com",
    category: "Assistants",
    is_featured: true,
    is_verified: true
  },
  {
    id: "fallback-copilot",
    name: "GitHub Copilot",
    slug: "github-copilot",
    description: "An AI coding assistant for code completion, chat, review, and software development workflows.",
    website_url: "https://github.com/features/copilot",
    category: "Coding",
    is_featured: true,
    is_verified: true
  },
  {
    id: "fallback-hugging-face",
    name: "Hugging Face",
    slug: "hugging-face",
    description: "An open model and dataset platform for discovering, evaluating, and sharing machine learning work.",
    website_url: "https://huggingface.co",
    category: "Models",
    is_featured: false,
    is_verified: true
  },
  {
    id: "fallback-perplexity",
    name: "Perplexity",
    slug: "perplexity",
    description: "An answer engine that searches the web and provides cited responses with source links.",
    website_url: "https://www.perplexity.ai",
    category: "Research",
    is_featured: false,
    is_verified: true
  },
  {
    id: "fallback-midjourney",
    name: "Midjourney",
    slug: "midjourney",
    description: "A generative image platform for creating and exploring visual concepts.",
    website_url: "https://www.midjourney.com",
    category: "Image",
    is_featured: false,
    is_verified: true
  },
  {
    id: "fallback-runway",
    name: "Runway",
    slug: "runway",
    description: "A creative AI platform for video generation, editing, and media production.",
    website_url: "https://runwayml.com",
    category: "Image & Video",
    is_featured: false,
    is_verified: true
  }
];

export function filterFallbackTools(search?: string, category?: string) {
  const normalizedSearch = search?.trim().toLocaleLowerCase("en") || "";
  const normalizedCategory = category?.trim().toLocaleLowerCase("en") || "";
  return FALLBACK_TOOLS.filter((tool) => {
    const matchesSearch = !normalizedSearch ||
      [tool.name, tool.description, tool.category].filter(Boolean).join(" ").toLocaleLowerCase("en").includes(normalizedSearch);
    const matchesCategory = !normalizedCategory ||
      tool.category?.toLocaleLowerCase("en") === normalizedCategory;
    return matchesSearch && matchesCategory;
  });
}
