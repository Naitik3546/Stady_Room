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
import { quotes, type Painting } from "../../data/paintings";
import { supabase } from "../../integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Tab = "Home" | "Friends" | "Spaces" | "Workspace";
type Action = "call" | "friends" | "note" | "workspace" | "account" | null;
type Friend = { id: string; username: string; avatar_url: string | null };
type SessionUser = { id: string; email: string | undefined };

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-700";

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
    <div className="relative mx-auto w-full max-w-[1180px] overflow-hidden rounded-[32px] border border-white/65 bg-white/70 text-stone-900 shadow-[0_28px_90px_rgba(27,24,20,.25),inset_0_1px_0_rgba(255,255,255,.9)] backdrop-blur-2xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-900/10 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full border border-stone-700"
          >
            <span className="size-3 rounded-full border border-stone-700" />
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
              className={`relative min-h-11 rounded-full px-3 text-sm transition hover:bg-black/5 sm:px-4 ${tab === item ? "font-medium" : "text-stone-600"}`}
            >
              {item}
              {tab === item && (
                <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-stone-800" />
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

      <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <main className="min-w-0">
          {tab === "Home" && (
            <>
              <section className="py-5 sm:py-8">
                <Clock />
                <p className="mt-1 text-center text-xs tracking-wide text-stone-500">
                  {timezone || "\u00a0"}
                </p>
              </section>
              <div className="mx-auto max-w-lg">
                <PaintingSearch onSelect={onSelectPainting} />
              </div>
              <section
                aria-label="Quick actions"
                className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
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
              <section className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-stone-900/10 bg-white/45 p-4">
                  <p className="text-xs font-medium uppercase tracking-[.18em] text-stone-500">
                    A thought for today
                  </p>
                  <blockquote className="mt-2 font-display text-xl leading-snug">
                    “{quotes[0]?.text}”
                  </blockquote>
                  <p className="mt-1 text-sm text-stone-600">— {quotes[0]?.by}</p>
                </div>
                <div className="rounded-2xl border border-stone-900/10 bg-white/45 p-4">
                  <p className="text-xs font-medium uppercase tracking-[.18em] text-stone-500">
                    Today’s artwork
                  </p>
                  <p className="mt-2 font-display text-xl italic">
                    {painting?.title ?? "Art for a quieter day"}
                  </p>
                  <p className="text-sm text-stone-600">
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
              <p className="mt-1 text-sm text-stone-600">
                Find your people and see when they’re around.
              </p>
              {friendError && (
                <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">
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
                      className="flex items-center gap-3 rounded-2xl bg-white/60 p-3"
                    >
                      <Avatar friend={friend} />
                      <span className="min-w-0 flex-1 truncate font-medium">
                        @{friend.username}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-stone-500">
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
              <p className="mt-1 text-sm text-stone-600">A calm place for every kind of focus.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTab("Workspace")}
                  className="rounded-2xl border border-stone-900/10 bg-white/50 p-5 text-left hover:bg-white/75"
                >
                  <span className="font-display text-2xl">Study space</span>
                  <p className="mt-1 text-sm text-stone-600">Personal notes and focus sessions</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("Workspace")}
                  className="rounded-2xl border border-stone-900/10 bg-white/50 p-5 text-left hover:bg-white/75"
                >
                  <span className="font-display text-2xl">Work space</span>
                  <p className="mt-1 text-sm text-stone-600">A clear desk for your next idea</p>
                </button>
              </div>
            </section>
          )}
          {tab === "Workspace" && (
            <section className="py-8">
              <h1 className="font-display text-4xl">Your workspace</h1>
              <p className="mt-1 text-sm text-stone-600">
                {user
                  ? "Notes sync to your account."
                  : "Notes save on this device until you sign in."}
              </p>
              <form
                onSubmit={saveNote}
                className="mt-6 space-y-3 rounded-2xl border border-stone-900/10 bg-white/55 p-4"
              >
                <label className="block text-sm font-medium" htmlFor="workspace-note-title">
                  New note
                </label>
                <input
                  id="workspace-note-title"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title"
                  maxLength={120}
                  required
                  className="min-h-11 w-full rounded-xl border border-stone-900/15 bg-white/70 px-3 outline-none focus:ring-2 focus:ring-stone-500"
                />
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Write something worth remembering…"
                  maxLength={20000}
                  rows={4}
                  className="w-full rounded-xl border border-stone-900/15 bg-white/70 p-3 outline-none focus:ring-2 focus:ring-stone-500"
                />
                <button className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-700">
                  Save note
                </button>
              </form>
            </section>
          )}
        </main>

        <aside className="rounded-2xl border border-stone-900/10 bg-white/45 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl">Friends</h2>
              <p className="text-xs text-stone-500">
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
            <p className="mt-5 rounded-xl bg-white/60 p-3 text-sm text-stone-600">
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
            <p className="mt-5 text-sm text-stone-500">No friends yet. Add someone by username.</p>
          )}
          {friendError && (
            <p role="alert" className="mt-3 text-xs text-red-700">
              {friendError}
            </p>
          )}
        </aside>
      </div>

      <div className="flex justify-center px-4 pb-5">
        <div className="flex w-full max-w-[420px] items-center gap-3 rounded-full border border-white/80 bg-white/80 px-3 py-2 shadow-lg backdrop-blur-xl">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-rose-200">
            <Music2 className="size-5 text-stone-700" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{title}</p>
            <p className="text-xs text-stone-500">Ambient tone · Aura</p>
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
              buttonClass + " size-10 bg-stone-900 text-white hover:bg-stone-700 hover:text-white"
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
          <Volume2 className="hidden size-4 text-stone-500 sm:block" aria-hidden="true" />
        </div>
      </div>
      {message && (
        <div
          role="status"
          className="mx-auto mb-4 w-fit rounded-full bg-stone-900 px-4 py-2 text-sm text-white"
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
              <p className="text-sm text-stone-600">Search by a unique Aura username.</p>
              <div className="flex gap-2">
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="@username"
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-stone-900/15 bg-white px-3"
                />
                <button className="min-h-11 rounded-xl bg-stone-900 px-4 text-white">
                  <Search className="size-4" />
                </button>
              </div>
              {message && (
                <p role="status" className="text-sm text-stone-700">
                  {message}
                </p>
              )}
            </form>
          )}
          {action === "note" && (
            <form onSubmit={saveNote} className="space-y-3">
              <p className="text-sm text-stone-600">
                {user
                  ? "This note will be saved to your account."
                  : "This note will be saved locally on this device."}
              </p>
              <input
                autoFocus
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title"
                maxLength={120}
                required
                className="min-h-11 w-full rounded-xl border border-stone-900/15 bg-white px-3"
              />
              <textarea
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write a quick note…"
                maxLength={20000}
                rows={4}
                className="w-full rounded-xl border border-stone-900/15 bg-white p-3"
              />
              <button className="rounded-full bg-stone-900 px-5 py-2.5 text-sm text-white">
                Save note
              </button>
              {message && (
                <p role="status" className="text-sm text-stone-700">
                  {message}
                </p>
              )}
            </form>
          )}
          {action === "call" && (
            <div className="space-y-3">
              <p className="text-sm text-stone-600">
                Choose a friend to invite to a voice or video call.
              </p>
              {friends.length ? (
                friends.map((friend) => (
                  <div key={friend.id} className="flex items-center gap-3 rounded-xl bg-white p-3">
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
                <p role="status" className="text-sm text-stone-700">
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
            <div className="space-y-3 text-sm text-stone-600">
              <p>Your personal workspace is ready for notes and focus sessions.</p>
              <button
                type="button"
                onClick={() => {
                  setTab("Workspace");
                  setAction(null);
                }}
                className="rounded-full bg-stone-900 px-5 py-2.5 text-white"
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
      className="group min-h-28 rounded-2xl border border-stone-900/10 bg-white/55 p-3 text-left transition hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-700 sm:p-4"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-white/70 text-stone-700 group-hover:bg-white">
        {icon}
      </span>
      <span className="mt-2 block text-sm font-medium">{title}</span>
      <span className="block text-xs text-stone-500">{detail}</span>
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
    <div className="mt-5 rounded-2xl border border-dashed border-stone-900/15 bg-white/30 p-5 text-center">
      <p className="text-sm text-stone-600">{text}</p>
      <button
        type="button"
        onClick={onClick}
        className="mt-3 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white"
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
        <p className="text-sm text-stone-600">Signed in as {user.email ?? "your Aura account"}.</p>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="rounded-full border border-stone-900/15 px-4 py-2 text-sm"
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
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-stone-900/15 bg-white px-3"
          />
        </label>
        {register && (
          <label className="block text-sm">
            Username
            <input
              required
              minLength={3}
              maxLength={20}
              pattern="[a-zA-Z0-9_]+"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-stone-900/15 bg-white px-3"
            />
          </label>
        )}
        <label className="block text-sm">
          Password
          <input
            type="password"
            required
            minLength={6}
            autoComplete={register ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-stone-900/15 bg-white px-3"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="w-full rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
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
        className="w-full rounded-full border border-stone-900/15 px-5 py-2.5 text-sm"
      >
        Continue with Google
      </button>
      <button
        type="button"
        onClick={() => setRegister((value) => !value)}
        className="w-full text-sm text-stone-600 underline"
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
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/35 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="aura-modal-title"
        className="w-full max-w-md rounded-3xl border border-white/70 bg-[#f7f5ef] p-5 shadow-2xl sm:p-7"
      >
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
