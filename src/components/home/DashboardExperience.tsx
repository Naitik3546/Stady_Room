import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Headphones,
  Mic2,
  Music2,
  Pause,
  Play,
  Search,
  User,
  UserPlus,
  Video,
  Volume2,
  X,
} from "lucide-react";
import { ArtStrip } from "./ArtStrip";
import { HomeHero } from "./HomeHero";
import { GlassCard } from "../GlassCard";
import { PaintingSearch } from "../PaintingSearch";
import { PrismFilters } from "../PrismFilters";
import { paintingUrl, type Painting } from "../../data/paintings";
import { usePaintingTone } from "../../hooks/use-painting-tone";
import { supabase } from "../../integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

const TABS = ["Home", "Friends", "Spaces", "Workspace"] as const;
type Tab = (typeof TABS)[number];
type Action = "call" | "friends" | "account" | null;
type Space = "student" | "business";
type Friend = { id: string; username: string; avatar_url: string | null };
type SessionUser = { id: string; email: string | undefined };

const TRACKS = [
  { title: "Lo-fi Rain Study", freq: 196 },
  { title: "Soft Rain", freq: 220 },
  { title: "Ocean Waves", freq: 174.61 },
];

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full transition hover:bg-ink/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink";
const solidButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-ink-inverse [text-shadow:none] transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";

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
  const [volume, setVolume] = useState(0.5);
  const [musicOpen, setMusicOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [space, setSpace] = useState<Space>("student");
  const [prism, setPrism] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    // Same check as GlassCard: only Chromium renders url() inside backdrop-filter.
    const ua = navigator.userAgent;
    const chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS|CriOS.*Safari\/6/.test(ua);
    setPrism(chromium && CSS.supports("backdrop-filter", "url(#prism-warp)"));
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const id = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(id);
  }, [message]);

  useEffect(() => {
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

  const startTone = (context: AudioContext, index: number) => {
    oscillatorRef.current?.stop();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = TRACKS[index]?.freq ?? 196;
    gain.gain.value = volume * 0.07;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillatorRef.current = oscillator;
    gainRef.current = gain;
  };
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
    startTone(context, track);
    setPlaying(true);
  };
  const selectTrack = (next: number) => {
    setTrack(next);
    if (playing && audioRef.current) startTone(audioRef.current, next);
  };
  const changeTrack = (direction: number) =>
    selectTrack((track + direction + TRACKS.length) % TRACKS.length);
  const changeVolume = (value: number) => {
    setVolume(value);
    if (gainRef.current) gainRef.current.gain.value = value * 0.07;
  };

  const openTab = (next: Tab) => {
    setTab(next);
    setMessage("");
  };
  const onTabKey = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = TABS.length - 1;
    const target =
      event.key === "ArrowRight"
        ? (index + 1) % TABS.length
        : event.key === "ArrowLeft"
          ? (index + last) % TABS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1;
    const next = TABS[target];
    if (!next) return;
    event.preventDefault();
    openTab(next);
    tabRefs.current[target]?.focus();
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
        .insert({ title, body: noteBody, space });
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

  const title = TRACKS[track]?.title ?? "";
  const presenceDot = (id: string) =>
    presence[id] === "online"
      ? "bg-emerald-500"
      : presence[id] === "away"
        ? "bg-amber-400"
        : "bg-stone-300";

  return (
    <div
      className={`aura-shell ${prism ? "prism-on " : ""}relative flex h-full w-full flex-col overflow-hidden`}
    >
      {tab === "Home" && <PrismFilters />}
      <div
        aria-hidden="true"
        className="aura-bottom-scrim pointer-events-none absolute inset-x-0 bottom-0 h-[clamp(9rem,26vh,14rem)]"
      />

      <header className="aura-topbar relative z-[2] grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-[clamp(.75rem,2.5vw,2rem)] py-1.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink"
          >
            <span className="size-3.5 rounded-full border border-ink" />
          </span>
          <span className="font-sans text-2xl font-semibold tracking-tight">Aura</span>
        </div>
        <div
          role="tablist"
          aria-label="Aura sections"
          className="col-span-2 row-start-2 flex items-center justify-center md:col-span-1 md:col-start-2 md:row-start-1"
        >
          {TABS.map((item, index) => (
            <span key={item} className="flex items-center">
              {index > 0 && (
                <span aria-hidden="true" className="px-0.5 text-ink-muted sm:px-1.5">
                  ·
                </span>
              )}
              <button
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`aura-tab-${item}`}
                aria-selected={tab === item}
                aria-controls="aura-tabpanel"
                tabIndex={tab === item ? 0 : -1}
                onClick={() => openTab(item)}
                onKeyDown={(event) => onTabKey(event, index)}
                className={`relative min-h-11 rounded-full px-2.5 text-sm transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:px-3.5 sm:text-base ${tab === item ? "font-medium text-ink" : "text-ink-muted"}`}
              >
                {item}
                {tab === item && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-ink"
                  />
                )}
              </button>
            </span>
          ))}
        </div>
        <div className="col-start-2 row-start-1 flex items-center gap-1.5 justify-self-end md:col-start-3">
          <button
            type="button"
            className={buttonClass + " size-11"}
            aria-label="Notifications"
            onClick={() => setMessage("You're all caught up.")}
          >
            <Bell className="size-5" />
          </button>
          <button
            type="button"
            className={buttonClass + " aura-chip size-11"}
            aria-label="Account and settings"
            onClick={() => setAction("account")}
          >
            <User className="size-5" />
          </button>
        </div>
      </header>

      <div
        role="tabpanel"
        id="aura-tabpanel"
        aria-labelledby={`aura-tab-${tab}`}
        className="relative z-[1] flex min-h-0 flex-1 flex-col"
      >
        {tab === "Home" ? (
          <section
            aria-label="Home"
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(1rem,4vh,2.25rem)] px-[clamp(.75rem,3vw,2.5rem)] py-3"
          >
            <HomeHero />
            <div className="frost-search w-full max-w-[400px]">
              <PaintingSearch onSelect={onSelectPainting} current={painting} />
            </div>
          </section>
        ) : (
          <div className="flex min-h-0 flex-1 justify-center px-[clamp(.75rem,3vw,2.5rem)] py-[clamp(.75rem,2.5vh,1.5rem)]">
            <div className="flex h-full w-full max-w-[900px] items-start">
              <GlassCard fit>
                <div data-tone={tone} className="aura-prism-panel rounded-[inherit]">
                  <div className="p-[clamp(1rem,2.5vw,1.75rem)]">
                    {tab === "Friends" && (
                      <section>
                        <div className="flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <h2 className="font-display text-4xl">Friends</h2>
                            <p className="mt-1 text-sm text-ink-muted">
                              Find your people and see when they’re around.
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setAction("friends")}
                              className={solidButton}
                            >
                              <UserPlus className="size-4" aria-hidden="true" />
                              Add Friends
                            </button>
                            <button
                              type="button"
                              onClick={() => setAction("call")}
                              className={buttonClass + " border border-ink/40 px-5 text-sm"}
                            >
                              <Headphones className="size-4" aria-hidden="true" />
                              Start Call
                            </button>
                          </div>
                        </div>
                        {friendError && (
                          <p
                            role="alert"
                            className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800 [text-shadow:none]"
                          >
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
                                className="prism-tile grid grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-center gap-2 rounded-2xl p-3"
                              >
                                <Avatar friend={friend} />
                                <span className="min-w-0 truncate font-medium">
                                  @{friend.username}
                                </span>
                                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                                  <i className={`size-2 rounded-full ${presenceDot(friend.id)}`} />
                                  {presence[friend.id] ?? "offline"}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Call @${friend.username}`}
                                  onClick={() =>
                                    setMessage(
                                      "Voice and video calls need a connected calling provider.",
                                    )
                                  }
                                  className={buttonClass + " size-11"}
                                >
                                  <Mic2 className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Video call @${friend.username}`}
                                  onClick={() =>
                                    setMessage(
                                      "Voice and video calls need a connected calling provider.",
                                    )
                                  }
                                  className={buttonClass + " size-11"}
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
                      <section>
                        <h2 className="font-display text-4xl">Spaces</h2>
                        <p className="mt-1 text-sm text-ink-muted">
                          A calm place for every kind of focus.
                        </p>
                        <div className="mt-6 grid gap-3 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSpace("student");
                              openTab("Workspace");
                            }}
                            className="prism-tile rounded-2xl p-5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            <span className="font-display text-2xl">Study space</span>
                            <p className="mt-1 text-sm text-ink-muted">
                              Personal notes and focus sessions
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSpace("business");
                              openTab("Workspace");
                            }}
                            className="prism-tile rounded-2xl p-5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            <span className="font-display text-2xl">Work space</span>
                            <p className="mt-1 text-sm text-ink-muted">
                              A clear desk for your next idea
                            </p>
                          </button>
                        </div>
                      </section>
                    )}
                    {tab === "Workspace" && (
                      <section>
                        <div className="flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <h2 className="font-display text-4xl">Your workspace</h2>
                            <p className="mt-1 text-sm text-ink-muted">
                              {user
                                ? "Notes sync to your account."
                                : "Notes save on this device until you sign in."}
                            </p>
                          </div>
                          <div
                            role="group"
                            aria-label="Workspace type"
                            className="prism-tile prism-pill flex p-1"
                          >
                            {(["student", "business"] as const).map((item) => (
                              <button
                                key={item}
                                type="button"
                                aria-pressed={space === item}
                                onClick={() => setSpace(item)}
                                className={`min-h-11 rounded-full px-4 text-sm capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${space === item ? "bg-ink font-medium text-ink-inverse [text-shadow:none]" : "text-ink-muted hover:text-ink"}`}
                              >
                                {item}
                              </button>
                            ))}
                          </div>
                        </div>
                        <form
                          onSubmit={saveNote}
                          aria-labelledby="workspace-note-heading"
                          className="prism-tile mt-6 space-y-3 rounded-2xl p-4"
                        >
                          <h3 id="workspace-note-heading" className="font-display text-2xl">
                            Create Note
                          </h3>
                          <GlassField>
                            <input
                              aria-label="Note title"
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
                              aria-label="Note"
                              value={noteBody}
                              onChange={(e) => setNoteBody(e.target.value)}
                              placeholder="Write a quick note…"
                              maxLength={20000}
                              rows={4}
                              className="prism-input w-full p-3"
                            />
                          </GlassField>
                          <button className={solidButton}>Save note</button>
                        </form>
                      </section>
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </div>

      <div className="relative z-[1] flex shrink-0 flex-col items-center gap-2 px-[clamp(.75rem,2vw,1.5rem)] pb-1">
        {message && (
          <div
            role="status"
            className="w-fit max-w-full rounded-full bg-ink px-4 py-2 text-center text-sm text-ink-inverse [text-shadow:none]"
          >
            {message}
          </div>
        )}
        <div className="relative w-full max-w-[22rem]">
          {musicOpen && (
            <div
              id="aura-track-list"
              className="absolute inset-x-0 bottom-[calc(100%+.5rem)] rounded-2xl border border-glass-foreground/20 bg-glass-panel p-2 text-glass-foreground backdrop-blur-md"
            >
              <ul aria-label="Tracks">
                {TRACKS.map((item, index) => (
                  <li key={item.title}>
                    <button
                      type="button"
                      aria-current={index === track ? "true" : undefined}
                      onClick={() => selectTrack(index)}
                      className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm transition hover:bg-glass-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-glass-foreground ${index === track ? "bg-glass-foreground/15 font-medium" : ""}`}
                    >
                      <Music2 className="size-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 truncate">{item.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <label className="mt-1 flex min-h-11 items-center gap-3 px-3 text-sm">
                <Volume2 className="size-4 shrink-0" aria-hidden="true" />
                <span className="sr-only">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(event) => changeVolume(Number(event.target.value))}
                  className="h-11 w-full accent-current"
                />
              </label>
            </div>
          )}
          <div className="frost-pill grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-1 pl-2 pr-1">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-100 to-rose-200">
              <Music2 className="size-4 text-stone-700" aria-hidden="true" />
            </div>
            <p className="min-w-0 truncate text-sm font-medium">{title}</p>
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                aria-label="Previous track"
                onClick={() => changeTrack(-1)}
                className={buttonClass + " size-11"}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label={playing ? "Pause ambient audio" : "Play ambient audio"}
                onClick={() => void toggleMusic()}
                className={
                  buttonClass + " size-11 bg-ink text-ink-inverse [text-shadow:none] hover:opacity-85"
                }
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
              <button
                type="button"
                aria-label="Next track"
                onClick={() => changeTrack(1)}
                className={buttonClass + " size-11"}
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Track list and volume"
                aria-expanded={musicOpen}
                aria-controls="aura-track-list"
                onClick={() => setMusicOpen((value) => !value)}
                className={buttonClass + " size-11"}
              >
                <ChevronUp
                  className={`size-4 transition-transform motion-reduce:transition-none ${musicOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      <ArtStrip
        painting={painting}
        onPrevious={onPrevious}
        onNext={onNext}
        onShuffle={onShuffle}
      />

      {action && (
        <div data-tone={tone}>
          <Modal
            title={
              action === "call"
                ? "Start a call"
                : action === "friends"
                  ? "Find a friend"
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
                      aria-label="Username"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="@username"
                      className="prism-input min-h-11 w-full px-3"
                    />
                  </GlassField>
                  <button
                    aria-label="Send friend request"
                    className="min-h-11 min-w-11 rounded-xl bg-ink px-4 text-ink-inverse [text-shadow:none]"
                  >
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
            {action === "call" && (
              <div className="space-y-3">
                <p className="text-sm text-ink-muted">
                  Choose a friend to invite to a voice or video call.
                </p>
                {friends.length ? (
                  friends.map((friend) => (
                    <div
                      key={friend.id}
                      className="prism-tile flex items-center gap-3 rounded-xl p-3"
                    >
                      <Avatar friend={friend} />
                      <span className="min-w-0 flex-1 truncate">@{friend.username}</span>
                      <button
                        type="button"
                        aria-label={`Start voice call with ${friend.username}`}
                        onClick={() =>
                          setMessage("Voice calling is not configured for this project yet.")
                        }
                        className={buttonClass + " size-11"}
                      >
                        <Mic2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Start video call with ${friend.username}`}
                        onClick={() =>
                          setMessage("Video calling is not configured for this project yet.")
                        }
                        className={buttonClass + " size-11"}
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
          </Modal>
        </div>
      )}
    </div>
  );
}

function GlassField({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`prism-tile prism-field block ${className}`}>{children}</span>;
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
    <div className="prism-tile mt-5 rounded-2xl p-5 text-center">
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
