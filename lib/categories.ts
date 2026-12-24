export const CATEGORIES = [
  { slug: "models", name: "AI Models", description: "The latest foundation models, releases, and benchmarks." },
  { slug: "tools", name: "AI Tools", description: "Useful AI products and workflows worth knowing about." },
  { slug: "research", name: "Research", description: "New papers, ideas, and breakthroughs in AI." },
  { slug: "robotics", name: "Robotics", description: "Intelligent machines moving into the real world." },
  { slug: "image-video", name: "Image & Video", description: "The creative frontier of generative media." },
  { slug: "industry", name: "Industry", description: "Business, policy, and the people shaping AI." },
  { slug: "agents", name: "AI Agents", description: "Systems that can plan, use tools, and get work done." },
  { slug: "startups", name: "Startups", description: "The next generation of AI companies." }
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function getCategory(slug: string) {
  return CATEGORIES.find((category) => category.slug === slug);
}
