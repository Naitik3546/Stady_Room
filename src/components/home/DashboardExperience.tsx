import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Headphones,
  Mic2,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  StickyNote,
  UsersRound,
  Video,
  Volume2,
  X,
} from "lucide-react";
import { Clock } from "../Clock";
import { PaintingSearch } from "../PaintingSearch";
import { PrismGlass } from "../PrismGlass";
import { paintingUrl, quotes, type Painting } from "../../data/paintings";
import { usePaintingTone } from "../../hooks/use-painting-tone";
import { supabase } from "../../integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Tab = "Home" | "Friends" | "Spaces" | "Workspace";
type Action = "call" | "friends" | "note" | "workspace" | "account" | null;
type Friend = { id: string; username: string; avatar_url: string | null };
type SessionUser = { id: string; email: string | undefined };

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full transition hover:bg-ink/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink";

export function DashboardExperience({
  painting,
  onSelectPainting,
  onPrevious,
  onNext,
  onShuffle,
}: {
  painting: Painting | null;
  onSelectPainting: (painting: Painting) => void;
  onPrevious: () => void;
  onNext: () => void;
  onShuffle: () => void;
}) {
  const tone = usePaintingTone(painting ? paintingUrl(painting) : null);
  const [tab, setTab] = useState<Tab>("Home");
  const [action, setAction] = useState<Action>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [presence, setPresence] = useState<Record<string, string>>({});
  const [friendError, setFriendError] = useState("");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [timezone, setTimezone] = useState("");
  const audioRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    let active = true;
    void supabase.auth.getUser().then(({ data, error }) => {
      if (error) setFriendError(error.message);
      else if (active && data.user) setUser({ id: data.user.id, email: data.user.email });
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active)
        setUser(session?.user ? { id: session.user.id, email: session.user.email } : null);
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setFriends([]);
      return () => {
        active = false;
      };
    }
    void (async () => {
      const { data: rows, error: friendsError } = await supabase
        .from("friendships")
        .select("requester_id,addressee_id")
        .eq("status", "accepted")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
      if (friendsError) {
        if (active) setFriendError(friendsError.message);
        return;
      }
      const ids = [
        ...new Set(
          (rows ?? []).map((row) =>
            row.requester_id === user.id ? row.addressee_id : row.requester_id,
          ),
        ),
      ];
      if (!ids.length) {
        if (active) setFriends([]);
        return;
      }
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id,username,avatar_url")
        .in("id", ids);
      if (!active) return;
      if (profileError) setFriendError(profileError.message);
      else setFriends(profiles ?? []);
    })();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setPresence({});
      return;
    }
    const channels: RealtimeChannel[] = [];
    const ownChannel = supabase.channel(`presence:${user.id}`, {
      config: { private: true, presence: { key: user.id } },
    });
    channels.push(ownChannel);
    const publishPresence = () =>
      ownChannel.track({
        status: document.visibilityState === "hidden" ? "away" : "online",
      });
    ownChannel.subscribe((status) => {
      if (status === "SUBSCRIBED") void publishPresence();
    });
    document.addEventListener("visibilitychange", publishPresence);

    for (const friend of friends) {
      const channel = supabase.channel(`presence:${friend.id}`, {
        config: { private: true, presence: { key: user.id } },
      });
      const syncPresence = () => {
        const values = Object.values(channel.presenceState()).flat() as { status?: unknown }[];
        const status = values.find((value) => typeof value.status === "string")?.status;
        setPresence((current) => ({
          ...current,
          [friend.id]: typeof status === "string" ? status : "offline",
        }));
      };
      channel.on("presence", { event: "sync" }, syncPresence).subscribe(syncPresence);
      channels.push(channel);
    }
    return () => {
      document.removeEventListener("visibilitychange", publishPresence);
      for (const channel of channels) void supabase.removeChannel(channel);
    };
  }, [user, friends]);

  useEffect(
    () => () => {
      oscillatorRef.current?.stop();
      void audioRef.current?.close();
    },
    [],
  );

  const toggleMusic = async () => {
    if (playing) {
      oscillatorRef.current?.stop();
      oscillatorRef.current = null;
      setPlaying(false);
      return;
    }
    const context = audioRef.current ?? new AudioContext();
    audioRef.current = context;
    if (context.state === "suspended") await context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = [196, 220, 174.61][track % 3] ?? 196;
    gain.gain.value = 0.035;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillatorRef.current = oscillator;
    setPlaying(true);
  };
  const changeTrack = (direction: number) => {
    const next = (track + direction + 3) % 3;
    setTrack(next);
    if (!playing) return;
    oscillatorRef.current?.stop();
    const context = audioRef.current;
    if (!context) {
      setPlaying(false);
      return;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = [196, 220, 174.61][next]!;
    gain.gain.value = 0.035;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillatorRef.current = oscillator;
  };

  const findFriend = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (!user) {
      setMessage("Sign in to search for and add friends.");
      return;
    }
    const username = query.trim().replace(/^@/, "").toLowerCase();
    if (!username) return;
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id,username")
      .eq("username", username)
      .maybeSingle();
    if (error) {
      setMessage(error.message);
      return;
    }
    if (!profile) {
      setMessage("No account found with that username.");
      return;
    }
    if (profile.id === user.id) {
      setMessage("That is your username.");
      return;
    }
    const { error: requestError } = await supabase.from("friendships").insert({
      requester_id: user.id,
      addressee_id: profile.id,
      status: "pending",
    });
    setMessage(
      requestError ? requestError.message : `Friend request sent to @${profile.username}.`,
    );
  };

  const saveNote = async (event: FormEvent) => {
    event.preventDefault();
    const title = noteTitle.trim();
    if (!title) return;
    if (user) {
      const { error } = await supabase
        .from("notes")
        .insert({ title, body: noteBody, space: "student" });
      if (error) {
        setMessage(error.message);
        return;
      }
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem("study-room-notes") ?? "[]") as {
          title: string;
          body: string;
        }[];
        localStorage.setItem(
          "study-room-notes",
          JSON.stringify([{ title, body: noteBody }, ...saved]),
        );
      } catch {
        setMessage("Could not save your note in this browser.");
        return;
      }
    }
    setMessage(
      user ? "Note saved to your account." : "Note saved on this device. Sign in to sync it.",
    );
    setNoteTitle("");
    setNoteBody("");
  };

  const title = ["Lo-fi Rain Study", "Soft Rain", "Ocean Waves"][track % 3];

  return (
    <div
      data-tone={tone}
      className="aura-prism-panel relative mx-auto w-full overflow-hidden rounded-[clamp(1.25rem,3vw,2rem)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(135deg,rgba(255,255,255,.08),transparent_38%,rgba(255,255,255,.02))] before:content-[''] lg:flex lg:h-full lg:min-h-0 lg:flex-col"
    >
      <header className="relative z-[1] flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/40 px-[clamp(.875rem,2vw,2rem)] py-[clamp(.5rem,1.4vh,.875rem)]">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full border border-ink"
          >
            <span className="size-3 rounded-full border border-ink" />
          </span>
          <span className="font-display text-2xl">Aura</span>
        </div>
        <nav aria-label="Aura navigation" className="flex items-center gap-1">
          {(["Home", "Friends", "Spaces", "Workspace"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              aria-current={tab === item ? "page" : undefined}
              className={`relative min-h-11 rounded-full px-3 text-sm transition hover:bg-ink/10 sm:px-4 ${tab === item ? "font-medium" : "text-ink-muted"}`}
            >
              {item}
              {tab === item && (
                <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-ink" />
              )}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={buttonClass + " size-11"}
            aria-label="Notifications"
            onClick={() => setMessage("You're all caught up.")}
          >
            <Bell className="size-4" />
          </button>
          <button
            type="button"
            className={buttonClass + " size-11"}
            aria-label="Account and settings"
            onClick={() => setAction("account")}
          >
            <CircleUserRound className="size-5" />
          </button>
        </div>
      </header>

      <div className="relative z-[1] grid gap-[clamp(.75rem,2vh,1.5rem)] p-[clamp(.75rem,2.2vw,2rem)] lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_clamp(13rem,22vw,17rem)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <main className="min-w-0 lg:flex lg:min-h-0 lg:flex-col lg:justify-between lg:overflow-hidden">
          {tab === "Home" && (
            <>
              <section className="py-3 sm:py-5 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:justify-center lg:py-[clamp(.25rem,1.2vh,.75rem)]">
                <Clock />
                <p className="mt-1 text-center text-xs tracking-wide text-ink-muted">
                  {timezone || "\u00a0"}
                </p>
              </section>
              <div className="mx-auto w-full max-w-[min(100%,36rem)] shrink-0">
                <PaintingSearch onSelect={onSelectPainting} />
              </div>
              <section
                aria-label="Quick actions"
                className="mt-[clamp(.75rem,1.6vh,1.25rem)] grid grid-cols-2 gap-[clamp(.5rem,1.2vw,.875rem)] sm:grid-cols-4 lg:shrink-0"
              >
                <ActionTile
                  icon={<Headphones />}
                  title="Start Call"
                  detail="Talk together"
                  onClick={() => setAction("call")}
                />
                <ActionTile
                  icon={<UsersRound />}
                  title="Add Friends"
                  detail="Find your people"
                  onClick={() => setAction("friends")}
                />
                <ActionTile
                  icon={<StickyNote />}
                  title="Create Note"
                  detail="Capture an idea"
                  onClick={() => setAction("note")}
                />
                <ActionTile
                  icon={<Sparkles />}
                  title="Open Workspace"
                  detail="Focus your way"
                  onClick={() => {
                    setTab("Workspace");
                    setAction("workspace");
                  }}
                />
              </section>
              <section className="mt-[clamp(.75rem,1.8vh,1.5rem)] grid gap-[clamp(.5rem,1.2vw,1rem)] sm:grid-cols-2 lg:shrink-0">
                <div className="prism-tile rounded-2xl p-[clamp(.75rem,1.5vw,1rem)]"><PrismGlass />
                  <p className="text-xs font-medium uppercase tracking-[.18em] text-ink-muted">
                    A thought for today
                  </p>
                  <blockquote className="mt-2 font-display text-xl leading-snug">
                    “{quotes[0]?.text}”
                  </blockquote>
                  <p className="mt-1 text-sm text-ink-muted">— {quotes[0]?.by}</p>
                </div>
                <div className="prism-tile rounded-2xl p-[clamp(.75rem,1.5vw,1rem)]"><PrismGlass />
                  <p className="text-xs font-medium uppercase tracking-[.18em] text-ink-muted">
                    Today’s artwork
                  </p>
                  <p className="mt-2 font-display text-xl italic">
                    {painting?.title ?? "Art for a quieter day"}
                  </p>
                  <p className="text-sm text-ink-muted">
                    {painting?.artist}
                    {painting ? ` · ${painting.year}` : ""}
                  </p>
                  <div className="mt-2 flex gap-1">
                    <button
                      type="button"
                      aria-label="Previous painting"
                      onClick={onPrevious}
                      className={buttonClass + " size-9"}
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next painting"
                      onClick={onNext}
                      className={buttonClass + " size-9"}
                    >
                      <ChevronRight className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Shuffle painting"
                      onClick={onShuffle}
                      className={buttonClass + " size-9"}
                    >
                      <Shuffle className="size-4" />
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
          {tab === "Friends" && (
            <section className="py-8">
              <h1 className="font-display text-4xl">Friends</h1>
              <p className="mt-1 text-sm text-ink-muted">
                Find your people and see when they’re around.
              </p>
              {friendError && (
                <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800 [text-shadow:none]">
                  {friendError}
                </p>
              )}
              {!user ? (
                <EmptyState
                  text="Sign in to see friends and live presence."
                  action="Sign in"
                  onClick={() => setAction("account")}
                />
              ) : friends.length ? (
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  {friends.map((friend) => (
                    <div
                      key={friend.id}
                      className="prism-tile flex items-center gap-3 rounded-2xl p-3"
                    ><PrismGlass />
                      <Avatar friend={friend} />
                      <span className="min-w-0 flex-1 truncate font-medium">
                        @{friend.username}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                        <i
                          className={`size-2 rounded-full ${
                            presence[friend.id] === "online"
                              ? "bg-emerald-500"
                              : presence[friend.id] === "away"
                                ? "bg-amber-400"
                                : "bg-stone-300"
                          }`}
                        />
                        {presence[friend.id] ?? "offline"}
                      </span>
                      <button
                        type="button"
                        aria-label={`Call @${friend.username}`}
                        onClick={() =>
                          setMessage("Voice and video calls need a connected calling provider.")
                        }
                        className={buttonClass + " size-9"}
                      >
                        <Mic2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Video call @${friend.username}`}
                        onClick={() =>
                          setMessage("Voice and video calls need a connected calling provider.")
                        }
                        className={buttonClass + " size-9"}
                      >
                        <Video className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  text="Your friend list is empty. Add a friend by username to get started."
                  action="Add a friend"
                  onClick={() => setAction("friends")}
                />
              )}
            </section>
          )}
          {tab === "Spaces" && (
            <section className="py-8">
              <h1 className="font-display text-4xl">Spaces</h1>
              <p className="mt-1 text-sm text-ink-muted">A calm place for every kind of focus.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTab("Workspace")}
                  className="prism-tile rounded-2xl p-5 text-left transition hover:bg-white/25"
                ><PrismGlass />
                  <span className="font-display text-2xl">Study space</span>
                  <p className="mt-1 text-sm text-ink-muted">Personal notes and focus sessions</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("Workspace")}
                  className="prism-tile rounded-2xl p-5 text-left transition hover:bg-white/25"
                ><PrismGlass />
                  <span className="font-display text-2xl">Work space</span>
                  <p className="mt-1 text-sm text-ink-muted">A clear desk for your next idea</p>
                </button>
              </div>
            </section>
          )}
          {tab === "Workspace" && (
            <section className="py-8">
              <h1 className="font-display text-4xl">Your workspace</h1>
              <p className="mt-1 text-sm text-ink-muted">
                {user
                  ? "Notes sync to your account."
                  : "Notes save on this device until you sign in."}
              </p>
              <form onSubmit={saveNote} className="prism-tile mt-6 flex flex-col gap-3 rounded-2xl p-4"><PrismGlass />
                <label className="block text-sm font-medium" htmlFor="workspace-note-title">
                  New note
                </label>
                <GlassField>
                  <input
                    id="workspace-note-title"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note title"
                    maxLength={120}
                    required
                    className="prism-input min-h-11 w-full px-3"
                  />
                </GlassField>
                <GlassField>
                  <textarea
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Write something worth remembering…"
                    maxLength={20000}
                    rows={4}
                    className="prism-input w-full p-3"
                  />
                </GlassField>
                <button className="self-start rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ink-inverse [text-shadow:none] hover:opacity-85">
                  Save note
                </button>
              </form>
            </section>
          )}
        </main>

        <aside className="prism-tile rounded-2xl p-[clamp(.875rem,1.7vw,1.25rem)] lg:min-h-0 lg:overflow-y-auto"><PrismGlass />
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl">Friends</h2>
              <p className="text-xs text-ink-muted">
                {user ? `${friends.length} connected` : "Your circle, at a glance"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAction("friends")}
              aria-label="Add friends"
              className={buttonClass + " size-10"}
            >
              <Plus className="size-4" />
            </button>
          </div>
          {!user ? (
            <p className="prism-tile mt-5 rounded-xl p-3 text-sm text-ink"><PrismGlass />
              Sign in to connect with friends and see their presence.
            </p>
          ) : friends.length ? (
            <ul className="mt-4 space-y-3">
              {friends.slice(0, 5).map((friend) => (
                <li key={friend.id} className="flex items-center gap-3">
                  <Avatar friend={friend} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    @{friend.username}
                  </span>
                  <span
                    className={`size-2 rounded-full ${
                      presence[friend.id] === "online"
                        ? "bg-emerald-500"
                        : presence[friend.id] === "away"
                          ? "bg-amber-400"
                          : "bg-stone-300"
                    }`}
                    title={presence[friend.id] ?? "Offline"}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-ink-muted">No friends yet. Add someone by username.</p>
          )}
          {friendError && (
            <p role="alert" className="mt-3 text-xs rounded-lg bg-red-50 px-2 py-1 text-red-800 [text-shadow:none]">
              {friendError}
            </p>
          )}
        </aside>
      </div>

      <div className="relative z-[1] flex shrink-0 justify-center px-[clamp(.75rem,2vw,1.5rem)] pb-[max(clamp(.5rem,1.4vh,1rem),env(safe-area-inset-bottom))]">
        <div className="prism-tile prism-pill flex w-full max-w-[min(100%,26rem)] items-center gap-[clamp(.25rem,1vw,.75rem)] rounded-full px-[clamp(.5rem,1.3vw,.875rem)] py-2"><PrismGlass />
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-rose-200">
            <Music2 className="size-5 text-stone-700" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{title}</p>
            <p className="text-xs text-ink-muted">Ambient tone · Aura</p>
          </div>
          <button
            type="button"
            aria-label="Previous track"
            onClick={() => changeTrack(-1)}
            className={buttonClass + " size-9"}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause ambient audio" : "Play ambient audio"}
            onClick={() => void toggleMusic()}
            className={
              buttonClass + " size-10 bg-ink text-ink-inverse [text-shadow:none] hover:opacity-85"
            }
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            type="button"
            aria-label="Next track"
            onClick={() => changeTrack(1)}
            className={buttonClass + " size-9"}
          >
            <ChevronRight className="size-4" />
          </button>
          <Volume2 className="hidden size-4 text-ink-muted sm:block" aria-hidden="true" />
        </div>
      </div>
      {message && (
        <div
          role="status"
          className="mx-auto mb-4 w-fit rounded-full bg-ink px-4 py-2 text-sm text-ink-inverse [text-shadow:none]"
        >
          {message}
        </div>
      )}

      {action && (
        <Modal
          title={
            action === "call"
              ? "Start a call"
              : action === "friends"
                ? "Find a friend"
                : action === "note"
                  ? "Create a note"
                  : action === "workspace"
                    ? "Workspace"
                    : "Your Aura account"
          }
          onClose={() => {
            setAction(null);
            setMessage("");
          }}
        >
          {action === "friends" && (
            <form onSubmit={findFriend} className="space-y-3">
              <p className="text-sm text-ink-muted">Search by a unique Aura username.</p>
              <div className="flex gap-2">
                <GlassField className="min-w-0 flex-1">
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="@username"
                    className="prism-input min-h-11 w-full px-3"
                  />
                </GlassField>
                <button className="min-h-11 rounded-xl bg-ink px-4 text-ink-inverse [text-shadow:none]">
                  <Search className="size-4" />
                </button>
              </div>
              {message && (
                <p role="status" className="text-sm text-ink-muted">
                  {message}
                </p>
              )}
            </form>
          )}
          {action === "note" && (
            <form onSubmit={saveNote} className="space-y-3">
              <p className="text-sm text-ink-muted">
                {user
                  ? "This note will be saved to your account."
                  : "This note will be saved locally on this device."}
              </p>
              <GlassField>
                <input
                  autoFocus
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title"
                  maxLength={120}
                  required
                  className="prism-input min-h-11 w-full px-3"
                />
              </GlassField>
              <GlassField>
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Write a quick note…"
                  maxLength={20000}
                  rows={4}
                  className="prism-input w-full p-3"
                />
              </GlassField>
              <button className="rounded-full bg-ink px-5 py-2.5 text-sm text-ink-inverse [text-shadow:none]">
                Save note
              </button>
              {message && (
                <p role="status" className="text-sm text-ink-muted">
                  {message}
                </p>
              )}
            </form>
          )}
          {action === "call" && (
            <div className="space-y-3">
              <p className="text-sm text-ink-muted">
                Choose a friend to invite to a voice or video call.
              </p>
              {friends.length ? (
                friends.map((friend) => (
                  <div key={friend.id} className="flex items-center gap-3 prism-tile rounded-xl p-3"><PrismGlass />
                    <Avatar friend={friend} />
                    <span className="flex-1">@{friend.username}</span>
                    <button
                      type="button"
                      aria-label={`Start voice call with ${friend.username}`}
                      onClick={() =>
                        setMessage("Voice calling is not configured for this project yet.")
                      }
                      className={buttonClass + " size-9"}
                    >
                      <Mic2 className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Start video call with ${friend.username}`}
                      onClick={() =>
                        setMessage("Video calling is not configured for this project yet.")
                      }
                      className={buttonClass + " size-9"}
                    >
                      <Video className="size-4" />
                    </button>
                  </div>
                ))
              ) : (
                <EmptyState
                  text={
                    user
                      ? "Add a friend before starting a call."
                      : "Sign in and add friends to start a call."
                  }
                  action={user ? "Add friends" : "Sign in"}
                  onClick={() => setAction(user ? "friends" : "account")}
                />
              )}
              {message && (
                <p role="status" className="text-sm text-ink-muted">
                  {message}
                </p>
              )}
            </div>
          )}
          {action === "account" && (
            <AccountForm
              user={user}
              onSignedIn={(id, email) => {
                setUser({ id, email });
                setAction(null);
              }}
            />
          )}
          {action === "workspace" && (
            <div className="space-y-3 text-sm text-ink-muted">
              <p>Your personal workspace is ready for notes and focus sessions.</p>
              <button
                type="button"
                onClick={() => {
                  setTab("Workspace");
                  setAction(null);
                }}
                className="rounded-full bg-ink px-5 py-2.5 text-ink-inverse [text-shadow:none]"
              >
                Open workspace
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function GlassField({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`prism-tile prism-field block ${className}`}><PrismGlass />{children}</span>;
}

function ActionTile({
  icon,
  title,
  detail,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="prism-tile group min-h-[clamp(5.25rem,11vh,7rem)] rounded-2xl p-[clamp(.5rem,1.25vw,.875rem)] text-left transition hover:-translate-y-0.5 hover:bg-white/25 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    ><PrismGlass />
      <span className="flex size-8 items-center justify-center rounded-xl border border-white/[0.35] bg-white/[0.12] text-ink group-hover:bg-white/30">
        {icon}
      </span>
      <span className="mt-2 block text-sm font-medium">{title}</span>
      <span className="block text-xs text-ink-muted">{detail}</span>
    </button>
  );
}

function EmptyState({
  text,
  action,
  onClick,
}: {
  text: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <div className="prism-tile mt-5 rounded-2xl p-5 text-center"><PrismGlass />
      <p className="text-sm text-ink-muted">{text}</p>
      <button
        type="button"
        onClick={onClick}
        className="mt-3 rounded-full bg-ink px-4 py-2 text-sm font-medium text-ink-inverse [text-shadow:none]"
      >
        {action}
      </button>
    </div>
  );
}

function Avatar({ friend }: { friend: Friend }) {
  return friend.avatar_url ? (
    <img src={friend.avatar_url} alt="" className="size-9 rounded-full object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-stone-200 text-sm font-medium text-stone-600"
    >
      {friend.username.slice(0, 1).toUpperCase()}
    </span>
  );
}

function AccountForm({
  user,
  onSignedIn,
}: {
  user: SessionUser | null;
  onSignedIn: (id: string, email?: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = register
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { username: username.trim().toLowerCase() } },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    if (result.data.session && result.data.user)
      onSignedIn(result.data.user.id, result.data.user.email);
    else setError("Check your email to confirm your new account before signing in.");
  };
  if (user)
    return (
      <div className="space-y-3">
        <p className="text-sm text-ink-muted">Signed in as {user.email ?? "your Aura account"}.</p>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="rounded-full border border-ink/40 px-4 py-2 text-sm"
        >
          Sign out
        </button>
      </div>
    );
  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm">
          Email
          <GlassField className="mt-1">
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="prism-input min-h-11 w-full px-3"
            />
          </GlassField>
        </label>
        {register && (
          <label className="block text-sm">
            Username
            <GlassField className="mt-1">
              <input
                required
                minLength={3}
                maxLength={20}
                pattern="[a-zA-Z0-9_]+"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="prism-input min-h-11 w-full px-3"
              />
            </GlassField>
          </label>
        )}
        <label className="block text-sm">
          Password
          <GlassField className="mt-1">
            <input
              type="password"
              required
              minLength={6}
              autoComplete={register ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="prism-input min-h-11 w-full px-3"
            />
          </GlassField>
        </label>
        {error && (
          <p role="alert" className="text-sm rounded-lg bg-red-50 px-2 py-1 text-red-800 [text-shadow:none]">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="w-full rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ink-inverse [text-shadow:none] disabled:opacity-50"
        >
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
        </button>
      </form>
      <button
        type="button"
        onClick={() =>
          void supabase.auth
            .signInWithOAuth({
              provider: "google",
              options: { redirectTo: window.location.origin },
            })
            .then(({ error: oauthError }) => {
              if (oauthError) setError(oauthError.message);
            })
        }
        className="w-full rounded-full border border-ink/40 px-5 py-2.5 text-sm"
      >
        Continue with Google
      </button>
      <button
        type="button"
        onClick={() => setRegister((value) => !value)}
        className="w-full text-sm text-ink-muted underline"
      >
        {register ? "Already have an account? Sign in" : "Create an account"}
      </button>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
      {/* The blur is a sibling, not a parent, so the dialog's prism edge still refracts what is behind it. */}
      <div aria-hidden="true" className="prism-scrim absolute inset-0" onMouseDown={onClose} />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="aura-modal-title"
        className="prism-tile w-full max-w-md rounded-3xl p-5 sm:p-7"
      ><PrismGlass />
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id="aura-modal-title" className="font-display text-3xl">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={buttonClass + " size-10"}
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
