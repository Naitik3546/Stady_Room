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

  it("enters the dashboard on Start Studying and returns with Overview", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    expect(dashboard()).toHaveAttribute("aria-hidden", "false");
    expect(landing()).toHaveAttribute("aria-hidden", "true");
    fireEvent.click(screen.getByRole("button", { name: "Overview" }));
    expect(landing()).toHaveAttribute("aria-hidden", "false");
    expect(dashboard()).toHaveAttribute("aria-hidden", "true");
  });

  it("shows Aura quick actions and saves a note locally when signed out", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    expect(screen.getByRole("navigation", { name: "Aura navigation" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Create Note/ }));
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

  it("keeps the same background painting across state changes", async () => {
    await setup();
    const before = screen.getByTestId("painting-caption").textContent;
    const src = document.querySelector("img")?.getAttribute("src");
    fireEvent.click(screen.getByRole("button", { name: "Start Studying" }));
    fireEvent.click(screen.getByRole("button", { name: "Overview" }));
    expect(screen.getByTestId("painting-caption").textContent).toBe(before);
    expect(document.querySelector("img")?.getAttribute("src")).toBe(src);
  });
});
