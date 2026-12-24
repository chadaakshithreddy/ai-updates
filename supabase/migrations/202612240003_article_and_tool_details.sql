alter table public.articles
  add column if not exists author_name text,
  add column if not exists image_attribution text,
  add column if not exists tags text[] not null default '{}',
  add column if not exists summary_origin text not null default 'unknown';

update public.articles set summary_origin = 'ai_generated'
where summary_origin = 'unknown' and status = 'pending_review' and source_id is not null and summary is not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'articles_summary_origin_check'
      and conrelid = 'public.articles'::regclass
  ) then
    alter table public.articles add constraint articles_summary_origin_check
      check (summary_origin in ('ai_generated', 'editor_written', 'publisher_excerpt', 'unknown'));
  end if;
end;
$$;

alter table public.ai_tools
  add column if not exists features text[] not null default '{}',
  add column if not exists pricing_model text not null default 'unknown';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'ai_tools_pricing_model_check'
      and conrelid = 'public.ai_tools'::regclass
  ) then
    alter table public.ai_tools add constraint ai_tools_pricing_model_check
      check (pricing_model in ('free', 'paid', 'freemium', 'unknown'));
  end if;
end;
$$;

update public.sources set feed_url = 'https://openai.com/news/rss.xml'
where homepage_url = 'https://openai.com' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://openai.com/news/rss.xml');

update public.sources set feed_url = 'https://blog.google/innovation-and-ai/technology/ai/rss/'
where homepage_url = 'https://ai.google' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://blog.google/innovation-and-ai/technology/ai/rss/');

update public.sources set feed_url = 'https://deepmind.google/blog/rss.xml'
where homepage_url = 'https://deepmind.google' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://deepmind.google/blog/rss.xml');

update public.sources set feed_url = 'https://techcrunch.com/category/artificial-intelligence/feed/'
where homepage_url = 'https://techcrunch.com' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://techcrunch.com/category/artificial-intelligence/feed/');

update public.sources set feed_url = 'https://blogs.nvidia.com/feed/'
where homepage_url = 'https://www.nvidia.com/en-us/ai' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://blogs.nvidia.com/feed/');

update public.sources set feed_url = 'https://huggingface.co/blog/feed.xml'
where homepage_url = 'https://huggingface.co' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://huggingface.co/blog/feed.xml');

update public.sources set feed_url = 'https://about.fb.com/news/feed/'
where homepage_url = 'https://ai.meta.com' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://about.fb.com/news/feed/');

update public.sources set feed_url = 'https://blogs.microsoft.com/feed/'
where homepage_url = 'https://www.microsoft.com/en-us/ai' and feed_url is null
  and not exists (select 1 from public.sources where feed_url = 'https://blogs.microsoft.com/feed/');

insert into public.sources (name, homepage_url, feed_url, is_enabled)
values
  ('Berkeley AI Research', 'https://bair.berkeley.edu/blog/', 'https://bair.berkeley.edu/blog/feed.xml', false),
  ('MIT Technology Review', 'https://www.technologyreview.com/topic/artificial-intelligence/', 'https://www.technologyreview.com/topic/artificial-intelligence/feed/', false)
on conflict (homepage_url) do nothing;

insert into public.ai_tools
  (name, slug, description, website_url, category, is_featured, is_verified, is_public, features, pricing_model)
values
  ('Meta AI', 'meta-ai', 'Meta''s AI assistant for questions, creative tasks, and conversations across Meta products.', 'https://ai.meta.com', 'AI Chatbots', false, true, true, array['AI assistant', 'Image generation', 'Meta product integration'], 'unknown'),
  ('Microsoft Copilot', 'microsoft-copilot', 'Microsoft''s AI assistant for web answers, writing, and productivity across Microsoft products.', 'https://copilot.com', 'AI Chatbots', false, true, true, array['Conversational assistant', 'Web answers', 'Microsoft product integration'], 'unknown'),
  ('Cursor', 'cursor', 'An AI coding environment designed for understanding and editing software projects.', 'https://cursor.com', 'AI Coding', false, true, true, array['Code generation', 'Codebase context', 'Agentic coding'], 'unknown'),
  ('Grammarly', 'grammarly', 'An AI communication assistant for improving clarity and writing across apps.', 'https://www.grammarly.com/ai', 'AI Writing', false, true, true, array['Writing assistance', 'Text revision', 'Communication support'], 'unknown'),
  ('Adobe Firefly', 'adobe-firefly', 'Adobe''s creative AI studio for generating and editing images, video, audio, and other content.', 'https://firefly.adobe.com', 'AI Image Generation', false, true, true, array['Image generation', 'Video generation', 'Audio generation'], 'unknown'),
  ('Pika', 'pika', 'A creative AI platform for generating and editing video, images, and audio.', 'https://pika.art', 'AI Video Generation', false, true, true, array['Video generation', 'Image creation', 'Audio tools'], 'unknown'),
  ('ElevenLabs', 'elevenlabs', 'A voice AI platform for speech generation and voice-focused AI applications.', 'https://elevenlabs.io', 'AI Audio', false, true, true, array['Speech generation', 'Voice tools', 'Voice agents'], 'unknown'),
  ('Suno', 'suno', 'An AI music platform for creating songs from ideas and prompts.', 'https://suno.com', 'AI Audio', false, true, true, array['Music generation', 'Song creation', 'Music editing'], 'unknown'),
  ('Notion AI', 'notion-ai', 'AI features in Notion for finding information, writing, and working with team knowledge.', 'https://www.notion.com/product/ai', 'AI Productivity', false, true, true, array['Knowledge search', 'Writing assistance', 'Workspace tasks'], 'unknown'),
  ('Zapier AI', 'zapier-ai', 'AI features for building automated workflows across connected apps.', 'https://zapier.com/ai', 'AI Automation', false, true, true, array['Workflow automation', 'AI agents', 'App integrations'], 'unknown'),
  ('n8n', 'n8n', 'A workflow automation platform with tools for building AI agent and model-powered workflows.', 'https://n8n.io/ai-agents/', 'AI Agents', false, true, true, array['Workflow automation', 'AI agents', 'Model integrations'], 'unknown'),
  ('LangChain', 'langchain', 'Developer tools for building, observing, and evaluating applications powered by language models.', 'https://www.langchain.com', 'AI Research', false, true, true, array['Model integrations', 'Agent development', 'Evaluation and observability'], 'unknown')
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  website_url = excluded.website_url,
  category = excluded.category,
  is_verified = excluded.is_verified,
  is_public = excluded.is_public,
  features = excluded.features,
  pricing_model = excluded.pricing_model;

update public.ai_tools set category = 'AI Chatbots', features = array['Conversational AI', 'Writing assistance', 'Code and data analysis'], pricing_model = 'unknown' where slug = 'chatgpt';
update public.ai_tools set category = 'AI Chatbots', features = array['Conversational AI', 'Document analysis', 'Code assistance'], pricing_model = 'unknown' where slug = 'claude';
update public.ai_tools set category = 'AI Chatbots', features = array['Multimodal assistant', 'Writing assistance', 'Workspace integrations'], pricing_model = 'unknown' where slug = 'gemini';
update public.ai_tools set category = 'AI Coding', features = array['Code completion', 'Code chat', 'Development workflow assistance'], pricing_model = 'unknown' where slug = 'github-copilot';
update public.ai_tools set category = 'AI Research', features = array['Model discovery', 'Datasets', 'Open-source collaboration'], pricing_model = 'unknown' where slug = 'hugging-face';
update public.ai_tools set category = 'AI Research', features = array['Web search', 'Cited answers', 'Follow-up research'], pricing_model = 'unknown' where slug = 'perplexity';
update public.ai_tools set category = 'AI Image Generation', features = array['Image generation', 'Visual exploration', 'Image editing'], pricing_model = 'unknown' where slug = 'midjourney';
update public.ai_tools set category = 'AI Video Generation', features = array['Video generation', 'Video editing', 'Creative production'], pricing_model = 'unknown' where slug = 'runway';
update public.ai_tools set website_url = 'https://ai.meta.com', category = 'AI Chatbots', features = array['AI assistant', 'Image generation', 'Meta product integration'], pricing_model = 'unknown' where slug = 'meta-ai';
update public.ai_tools set website_url = 'https://copilot.com', category = 'AI Chatbots', features = array['Conversational assistant', 'Web answers', 'Microsoft product integration'], pricing_model = 'unknown' where slug = 'microsoft-copilot';
