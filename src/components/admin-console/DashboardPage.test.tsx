import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { userEvent } from "@/lib/test-user";
import { UtmAchievement } from "./Achievements";
import { ActionPanel } from "./ActionPanel";

describe("the console's static dashboard", () => {
  it("adds up what is waiting in the action panel", () => {
    render(<ActionPanel />);

    expect(screen.getByRole("heading", { name: /Perlu tindakan/ })).toHaveTextContent("20");
  });

  it("regroups the UTM figures by source, then by medium", async () => {
    render(<UtmAchievement />);
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(9);

    await userEvent.click(screen.getByRole("tab", { name: "Source" }));
    // Instagram's paid and organic rows merge: 7 combinations become 6 sources.
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(8);
    expect(screen.getByText("Rp42.026.168")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Medium" }));
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(7);
  });
});
