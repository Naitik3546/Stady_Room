import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudyRoom } from "../components/StudyRoom";

const dashboard = () => screen.getByTestId("dashboard");
const landing = () => screen.getByTestId("landing");

async function setup() {
  render(<StudyRoom />);
  await act(async () => { await new Promise((r) => requestAnimationFrame(() => r(null))); });
}

describe("Study Room landing and dashboard", () => {
  beforeEach(() => { localStorage.clear(); vi.spyOn(Math, "random").mockReturnValue(0.3); });

  it("shows the landing first", async () => {
    await setup();
    expect(landing()).toHaveAttribute("aria-hidden", "false");
    expect(dashboard()).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("heading", { name: "A quiet sanctuary for deep study." })).toBeInTheDocument();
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
