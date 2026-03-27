import { FormEvent, memo, useEffect, useMemo, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowLeft, Heart, Languages, Search, Send } from 'lucide-react';
import { useAppShell } from '../context/AppShellContext';
import { useCachedResource } from '../hooks/useCachedResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { supabase } from '../lib/supabase';
import { formatLongDate, stubTranslate } from '../lib/utils';
import { BlogPost, Profile } from '../types';

interface BlogFeedProps {
  profile: Profile;
  onBack: () => void;
}

const likeKey = 'babaji-liked-posts';

const BlogCard = memo(function BlogCard({
  post,
  translated,
  liked,
  onToggleLike,
}: {
  post: BlogPost;
  translated: string;
  liked: boolean;
  onToggleLike: (postId: string) => void;
}) {
  return (
    <article className="rounded-[2rem] border border-sand bg-white/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-ink">{post.author_name || 'Practitioner'}</h2>
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
            {post.created_at ? formatLongDate(post.created_at) : 'Recent'}
          </p>
        </div>
        <div className="rounded-full bg-cream px-3 py-1 text-xs text-stone-600">
          {post.original_language?.toUpperCase() || 'EN'}
        </div>
      </div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-stone-700">{post.content}</p>
      {post.photo_url && (
        <img
          src={post.photo_url}
          alt="Community post"
          loading="lazy"
          className="mt-4 h-64 w-full rounded-[1.5rem] object-cover"
        />
      )}
      <div className="mt-4 rounded-2xl bg-cream/70 px-4 py-4 text-sm text-stone-600">
        <div className="mb-2 flex items-center gap-2 font-semibold text-gold">
          <Languages size={16} />
          Auto-translation stub
        </div>
        {translated}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onToggleLike(post.id)}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
            liked ? 'bg-magenta text-white' : 'bg-cream text-stone-700'
          }`}
        >
          <Heart size={16} />
          {liked ? 'Liked' : 'Like'}
        </button>
        <span className="rounded-full bg-cream px-3 py-2 text-xs text-stone-500">Comments stub</span>
      </div>
    </article>
  );
});

export function BlogFeed({ profile, onBack }: BlogFeedProps) {
  const { scrollElementRef, registerRefresh } = useAppShell();
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const debouncedSearch = useDebouncedValue(search, 300);

  const postsResource = useCachedResource<BlogPost[]>({
    cacheKey: 'blog:posts',
    loader: async () => {
      const { data, error } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false });
      if (error) throw error;

      const authorIds = [...new Set((data ?? []).map((post) => post.author_id))];
      let authorMap = new Map<string, string>();
      if (authorIds.length > 0) {
        const { data: authors } = await supabase.from('profiles').select('id, display_name').in('id', authorIds);
        authorMap = new Map((authors ?? []).map((author) => [author.id, author.display_name || 'Practitioner']));
      }

      return ((data ?? []) as BlogPost[]).map((post) => ({
        ...post,
        author_name: authorMap.get(post.author_id) ?? 'Practitioner',
      }));
    },
  });

  useEffect(() => {
    const stored = window.localStorage.getItem(likeKey);
    if (stored) setLikedPosts(JSON.parse(stored) as string[]);
  }, []);

  useEffect(() => registerRefresh('blog', async () => {
    await postsResource.refresh();
  }), [postsResource, registerRefresh]);

  const likedSet = useMemo(() => new Set(likedPosts), [likedPosts]);

  const filteredPosts = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return postsResource.data ?? [];
    return (postsResource.data ?? []).filter((post) =>
      [post.content, post.author_name, post.original_language].some((value) =>
        value?.toLowerCase().includes(query),
      ),
    );
  }, [debouncedSearch, postsResource.data]);

  const rowVirtualizer = useVirtualizer({
    count: filteredPosts.length,
    getScrollElement: () => scrollElementRef.current,
    estimateSize: () => 360,
    overscan: 6,
  });

  const handlePublish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    if (!content.trim()) return;

    const { data, error } = await supabase
      .from('blog_posts')
      .insert({
        author_id: profile.id,
        content: content.trim(),
        original_language: profile.language ?? 'en',
        translations: {},
      })
      .select()
      .single();

    if (error) {
      setStatus(error.message);
      return;
    }

    postsResource.setData([{ ...(data as BlogPost), author_name: profile.display_name }, ...(postsResource.data ?? [])]);
    setContent('');
    setStatus('Reflection published.');
  };

  const toggleLike = (postId: string) => {
    const next = likedSet.has(postId) ? likedPosts.filter((id) => id !== postId) : [...likedPosts, postId];
    setLikedPosts(next);
    window.localStorage.setItem(likeKey, JSON.stringify(next));
  };

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-stone-600">
        <ArrowLeft size={18} />
        Back
      </button>

      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Community</p>
        <h1 className="font-display text-5xl text-ink">Blog Feed</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Publish short reflections to the sangha. Likes are stored per device because the provided schema does not include a like table.
        </p>
      </section>

      <form onSubmit={handlePublish} className="rounded-[2rem] border border-sand bg-white/80 p-5">
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="min-h-28 w-full rounded-2xl border border-sand bg-cream/70 px-4 py-4 outline-none focus:border-gold"
          placeholder="Share a reflection from practice, service, or study..."
        />
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-stone-500">Translation stub uses the profile language locally.</p>
          <button type="submit" className="flex items-center gap-2 rounded-2xl bg-magenta px-4 py-3 font-semibold text-white">
            <Send size={18} />
            Publish
          </button>
        </div>
      </form>

      <div className="flex items-center gap-3 rounded-[1.75rem] border border-sand bg-white/80 px-4 py-3">
        <Search size={18} className="text-stone-500" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full bg-transparent outline-none"
          placeholder="Search reflections or authors"
        />
      </div>

      {status && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm text-stone-700">{status}</p>}
      {postsResource.error && (
        <p className="rounded-2xl bg-magenta/10 px-4 py-3 text-sm text-magenta">{postsResource.error}</p>
      )}
      {postsResource.loading && !(postsResource.data ?? []).length && (
        <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">Loading posts...</p>
      )}
      {!postsResource.loading && filteredPosts.length === 0 && (
        <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">
          {debouncedSearch ? 'No posts match your search.' : 'No community posts yet.'}
        </p>
      )}

      {filteredPosts.length > 0 && (
        <div className="space-y-4" style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const post = filteredPosts[virtualRow.index];
            const translated =
              post.translations?.[profile.language ?? 'en'] ??
              stubTranslate(post.content, profile.language ?? 'en');

            return (
              <div
                key={virtualRow.key}
                className="left-0 top-0 w-full"
                style={{
                  position: 'absolute',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <BlogCard
                  post={post}
                  translated={translated}
                  liked={likedSet.has(post.id)}
                  onToggleLike={toggleLike}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
