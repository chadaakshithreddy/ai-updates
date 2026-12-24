create unique index if not exists sources_homepage_url_idx
  on public.sources (homepage_url);

insert into public.sources (name, homepage_url, feed_url, is_enabled)
values
  ('OpenAI', 'https://openai.com', null, false),
  ('Anthropic', 'https://www.anthropic.com', null, false),
  ('Google AI', 'https://ai.google', null, false),
  ('Google DeepMind', 'https://deepmind.google', null, false),
  ('Microsoft AI', 'https://www.microsoft.com/en-us/ai', null, false),
  ('Meta AI', 'https://ai.meta.com', null, false),
  ('NVIDIA AI', 'https://www.nvidia.com/en-us/ai', null, false),
  ('Hugging Face', 'https://huggingface.co', null, false),
  ('arXiv', 'https://arxiv.org', null, false),
  ('TechCrunch', 'https://techcrunch.com', null, false)
on conflict (homepage_url) do update set
  name = excluded.name,
  is_enabled = public.sources.is_enabled;

insert into public.ai_tools
  (name, slug, description, website_url, category, is_featured, is_verified, is_public)
values
  ('ChatGPT', 'chatgpt', 'OpenAI''s conversational assistant for writing, analysis, coding, and research workflows.', 'https://chatgpt.com', 'Assistants', true, true, true),
  ('Claude', 'claude', 'Anthropic''s assistant for conversations, document analysis, writing, and software tasks.', 'https://claude.ai', 'Assistants', true, true, true),
  ('Gemini', 'gemini', 'Google''s multimodal AI assistant for questions, writing, image understanding, and productivity.', 'https://gemini.google.com', 'Assistants', true, true, true),
  ('GitHub Copilot', 'github-copilot', 'An AI coding assistant for code completion, chat, review, and software development workflows.', 'https://github.com/features/copilot', 'Coding', true, true, true),
  ('Hugging Face', 'hugging-face', 'An open model and dataset platform for discovering, evaluating, and sharing machine learning work.', 'https://huggingface.co', 'Models', false, true, true),
  ('Perplexity', 'perplexity', 'An answer engine that searches the web and provides cited responses with source links.', 'https://www.perplexity.ai', 'Research', false, true, true),
  ('Midjourney', 'midjourney', 'A generative image platform for creating and exploring visual concepts.', 'https://www.midjourney.com', 'Image', false, true, true),
  ('Runway', 'runway', 'A creative AI platform for video generation, editing, and media production.', 'https://runwayml.com', 'Image & Video', false, true, true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  website_url = excluded.website_url,
  category = excluded.category,
  is_featured = excluded.is_featured,
  is_verified = excluded.is_verified,
  is_public = excluded.is_public;
