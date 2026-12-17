import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PaintingSearch } from "../components/PaintingSearch";
import { paintings } from "../data/paintings";

describe("PaintingSearch current painting", () => {
  it("shows the displayed painting in the placeholder and updates when it changes", () => {
    const first = paintings[0]!;
    const second = paintings[1]!;
    const { rerender } = render(<PaintingSearch onSelect={() => {}} current={first} />);
    const input = screen.getByRole("combobox");
    expect(input).toHaveAttribute(
      "placeholder",
      `${first.title} · ${first.artist}, ${first.year}`,
    );
    expect(input).toHaveAccessibleDescription(new RegExp(first.title));

    rerender(<PaintingSearch onSelect={() => {}} current={second} />);
    const placeholder = input.getAttribute("placeholder") ?? "";
    expect(placeholder).toContain(second.title);
    expect(placeholder).toContain(second.artist);
    expect(placeholder).not.toContain(first.title);

    rerender(<PaintingSearch onSelect={() => {}} current={null} />);
    expect(input).toHaveAttribute("placeholder", "Search paintings…");
  });
});
