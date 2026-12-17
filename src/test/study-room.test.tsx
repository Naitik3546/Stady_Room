import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StudyRoom } from "../components/StudyRoom";

const dashboard = () => screen.getByTestId("dashboard");
const landing = () => screen.getByTestId("landing");

async function setup() {
  render(<StudyRoom />);
  await act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1800);
  }); // let the glass sweep finish
}

describe("Study Room landing and dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("sweeps one full-width glass sheet in, settles on the left, then reveals the text", async () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      ...original(q),
      matches: q.includes("min-width"),
    })) as typeof window.matchMedia;
    render(<StudyRoom />);
    expect(landing()).toHaveAttribute("data-phase", "off");
    expect(screen.queryByRole("heading", { name: "A quiet sanctuary for deep study." })).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(landing()).toHaveAttribute("data-phase", "settled");
    expect(screen.queryByRole("heading", { name: "A quiet sanctuary for deep study." })).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    expect(
      screen.getByRole("heading", { name: "A quiet sanctuary for deep study." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Studying" })).toBeInTheDocument();
    window.matchMedia = original;
  });

  it("shows the landing first", async () => {
    await setup();
    expect(landing()).toHaveAttribute("aria-hidden", "false");
    expect(dashboard()).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.getByRole("heading", { name: "A quiet sanctuary for deep study." }),
    ).toBeInTheDocument();
  });

  it("enters the dashboard on Start Studying with no floating corner buttons", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    expect(dashboard()).toHaveAttribute("aria-hidden", "false");
    expect(landing()).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button", { name: "Overview" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Wallpaper controls" })).toBeNull();
  });

  it("shows the Home hero, search, art strip and no quick-action tiles", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    expect(screen.getByRole("tab", { name: "Home" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("home-greeting")).toHaveTextContent(
      /^Good (morning|afternoon|evening)$/,
    );
    expect(screen.getByTestId("home-clock")).toHaveTextContent(/^\d{2}:\d{2}$/);
    expect(screen.getByTestId("home-date")).toHaveTextContent(
      /^[A-Z][a-z]{2} · [A-Z][a-z]{2} \d{1,2}, \d{4}$/,
    );
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.getByText("On art")).toBeInTheDocument();
    expect(screen.getByText("Today’s painting")).toBeInTheDocument();
    for (const name of [/Start Call/, /Add Friends/, /Create Note/, /Open Workspace/])
      expect(screen.queryByRole("button", { name })).toBeNull();
    expect(screen.queryByTestId("painting-caption")).toBeNull();
  });

  it("switches tabs by click and arrow keys", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Home",
      "Friends",
      "Spaces",
      "Workspace",
    ]);
    fireEvent.click(screen.getByRole("tab", { name: "Spaces" }));
    expect(screen.getByRole("heading", { name: "Spaces" })).toBeInTheDocument();
    expect(screen.queryByTestId("home-clock")).toBeNull();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Spaces" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Workspace" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "Your workspace" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Workspace" }), { key: "ArrowRight" });
    expect(screen.getByTestId("home-clock")).toBeInTheDocument();
  });

  it("reaches Add Friends and Start Call from the Friends tab", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    fireEvent.click(screen.getByRole("tab", { name: "Friends" }));
    expect(screen.getByRole("button", { name: "Start Call" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add Friends" }));
    expect(screen.getByRole("dialog", { name: "Find a friend" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("@username")).toBeInTheDocument();
  });

  it("creates a note from the Workspace tab and saves it locally when signed out", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    fireEvent.click(screen.getByRole("tab", { name: "Workspace" }));
    expect(screen.getByRole("heading", { name: "Create Note" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "student" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "business" }));
    expect(screen.getByRole("button", { name: "business" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.change(screen.getByPlaceholderText("Note title"), {
      target: { value: "Reading list" },
    });
    fireEvent.change(screen.getByPlaceholderText("Write a quick note…"), {
      target: { value: "Finish chapter three" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Note saved on this device.");
    expect(JSON.parse(localStorage.getItem("study-room-notes") ?? "[]")).toEqual([
      { title: "Reading list", body: "Finish chapter three" },
    ]);
  });

  it("does not enter the dashboard on wheel, scroll or touch", async () => {
    await setup();
    fireEvent.wheel(window, { deltaY: 400 });
    fireEvent.scroll(window);
    fireEvent.touchMove(landing());
    expect(dashboard()).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps the same background painting across state changes, with one caption per state", async () => {
    await setup();
    expect(screen.getByTestId("painting-caption")).toHaveTextContent(/^Today's painting/);
    const landingCaption = screen.getByTestId("painting-caption").textContent ?? "";
    const before = screen.getByTestId("dashboard-caption").textContent ?? "";
    const titleOnly = before.split(" · ")[0] ?? "";
    expect(titleOnly.length).toBeGreaterThan(0);
    expect(landingCaption).toContain(titleOnly);
    const src = document.querySelector("img")?.getAttribute("src");
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    expect(screen.getByTestId("dashboard-caption").textContent).toBe(before);
    expect(screen.queryByTestId("painting-caption")).toBeNull();
    expect(document.querySelector("img")?.getAttribute("src")).toBe(src);
  });
});
