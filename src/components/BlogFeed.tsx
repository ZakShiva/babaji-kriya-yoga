import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Heart, Languages, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BlogPost, Profile } from '../types';
import { formatLongDate, stubTranslate } from '../lib/utils';

interface BlogFeedProps {
  profile: Profile;
  onBack: () => void;
}

const likeKey = 'babaji-liked-posts';

export function BlogFeed({ profile, onBack }: BlogFeedProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);

  useEffect(() => {
    const stored = window.localStorage.getItem(likeKey);
    if (stored) setLikedPosts(JSON.parse(stored) as string[]);
  }, []);

  const likedSet = useMemo(() => new Set(likedPosts), [likedPosts]);

  useEffect(() => {
    const loadPosts = async () => {
      const { data, error } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false });
      if (error) {
        setStatus(error.message);
        setLoading(false);
        return;
      }

      const authorIds = [...new Set((data ?? []).map((post) => post.author_id))];
      let authorMap = new Map<string, string>();
      if (authorIds.length > 0) {
        const { data: authors } = await supabase.from('profiles').select('id, display_name').in('id', authorIds);
        authorMap = new Map((authors ?? []).map((author) => [author.id, author.display_name || 'Practitioner']));
      }

      setPosts(
        ((data ?? []) as BlogPost[]).map((post) => ({
          ...post,
          author_name: authorMap.get(post.author_id) ?? 'Practitioner',
        })),
      );
      setLoading(false);
    };

    void loadPosts();
  }, []);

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

    setPosts((current) => [{ ...(data as BlogPost), author_name: profile.display_name }, ...current]);
    setContent('');
    setStatus('Reflection published.');
  };

  const toggleLike = (postId: string) => {
    const next = likedSet.has(postId)
      ? likedPosts.filter((id) => id !== postId)
      : [...likedPosts, postId];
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

      {status && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm text-stone-700">{status}</p>}

      <div className="space-y-4">
        {loading && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">Loading posts...</p>}
        {!loading && posts.length === 0 && (
          <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">No community posts yet.</p>
        )}
        {posts.map((post) => {
          const translated =
            post.translations?.[profile.language ?? 'en'] ??
            stubTranslate(post.content, profile.language ?? 'en');
          return (
            <article key={post.id} className="rounded-[2rem] border border-sand bg-white/80 p-5">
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
                  onClick={() => toggleLike(post.id)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                    likedSet.has(post.id) ? 'bg-magenta text-white' : 'bg-cream text-stone-700'
                  }`}
                >
                  <Heart size={16} />
                  {likedSet.has(post.id) ? 'Liked' : 'Like'}
                </button>
                <span className="rounded-full bg-cream px-3 py-2 text-xs text-stone-500">Comments stub</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
