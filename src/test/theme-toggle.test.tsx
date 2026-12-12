import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeToggle, themeInitScript } from "@/components/selftest/ThemeToggle";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("Optional evening mode", () => {
  it("keeps light mode as the default", () => {
    render(<ThemeToggle />);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("false");
  });

  it("switches to dark and back and saves each choice", () => {
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("selftest-theme")).toBe("dark");
    fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("selftest-theme")).toBe("light");
  });

  it("restores saved dark mode before rendering the toggle", () => {
    localStorage.setItem("selftest-theme", "dark");
    window.eval(themeInitScript);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    render(<ThemeToggle />);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  });
});