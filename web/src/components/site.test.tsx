import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { PlaceholderPage, StoreAvailability } from "./content";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

vi.mock("next/navigation", () => ({ usePathname: () => "/search" }));

describe("public pages", () => {
  it("renders the original hero and planned product sections", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Lost something? Let's find it.");
    expect(screen.getByRole("img", { name: /keys, an earbud case/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How it will work" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What we’re building" })).toBeInTheDocument();
  });

  it.each([
    ["I Lost an Item", "Report Lost Item", "Find your missing belongings.", "/report/lost"],
    ["I Found an Item", "Report Found Item", "Help return something to its owner.", "/report/found"],
  ])("renders %s as a single accessible card link", (title, label, description, route) => {
    render(<Home />);
    const card = within(screen.getByRole("list", { name: "Reporting options" })).getByRole("link", { name: label });
    expect(card).toHaveAttribute("href", route);
    expect(card).toHaveAccessibleDescription(description);
    expect(within(card).getByRole("heading", { name: title })).toBeVisible();
    expect(card.querySelector("a, button")).toBeNull();
    expect(card.querySelector("svg")).toHaveAttribute("width", "38");
  });

  it("provides public desktop links and a native mobile popover trigger", () => {
    render(<><SiteHeader /><SiteFooter /></>);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    const desktop = nav.querySelector(".desktop-links") as HTMLElement;
    expect(within(desktop).getByRole("link", { name: "Search" })).toHaveAttribute("aria-current", "page");
    expect(within(desktop).getAllByRole("link")).toHaveLength(5);
    expect(within(nav).getByRole("button", { name: "Menu" })).toHaveAttribute("popovertarget", "site-menu");
    expect(nav.querySelector("#site-menu")).toHaveAttribute("popover", "auto");
    expect(screen.queryByRole("link", { name: /admin|github/i })).not.toBeInTheDocument();
  });

  it("shows both store statuses without fake links", () => {
    render(<StoreAvailability />);
    expect(screen.getByText("Google Play")).toBeInTheDocument();
    expect(screen.getByText("App Store")).toBeInTheDocument();
    expect(screen.getAllByText("Coming Soon")).toHaveLength(2);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it.each(["lost", "found", "search"] as const)("renders a development placeholder for %s", (kind) => {
    const { container } = render(<PlaceholderPage kind={kind} />);
    expect(screen.getByRole("heading", { name: "In development" })).toBeInTheDocument();
    expect(container.querySelector("form, input, textarea")).toBeNull();
  });
});
