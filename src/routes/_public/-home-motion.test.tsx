import { act, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aCampaign, anImpact, renderApp } from "@/lib/render-app";
import { server } from "@/lib/test-server";
import { userEvent } from "@/lib/test-user";

// The suite runs under reduced motion (vitest.setup.ts); these tests turn motion on.
const reduced = window.matchMedia;

beforeEach(() => {
  window.matchMedia = ((query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
  window.IntersectionObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  window.matchMedia = reduced;
  vi.restoreAllMocks();
});

// A promise a test settles by hand, to hold one response while it looks at the page.
function closedGate() {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  return { gate, release };
}

function listPage(data: object[], nextCursor: string | null = null) {
  return HttpResponse.json({ data, pagination: { next_cursor: nextCursor } });
}

function campaigns(count: number) {
  return [...Array(count).keys()].map((index) =>
    aCampaign({ id: index + 1, slug: `k-${index + 1}`, title: `Kampanye ${index + 1}` }),
  );
}

function homeServer(rows: object[]) {
  server.use(
    http.get("/api/v1/campaigns", () => listPage(rows)),
    http.get("/api/v1/updates", () => listPage([])),
    http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
  );
}

function heroPhotos() {
  const hero = document.querySelector("section") as HTMLElement;

  return [...hero.querySelectorAll(".inverse-ground > div.absolute")].filter(
    (node) => !node.classList.contains("photo-scrim"),
  );
}

describe("the home page with motion on", () => {
  it("changes the hero's photo every 6 seconds, and stops when paused", async () => {
    // The timer is captured rather than faked, so the page's own waiting keeps its real clock.
    const timers: { callback: () => void; delay: number; cleared: boolean }[] = [];
    vi.spyOn(window, "setInterval").mockImplementation(((callback: () => void, delay: number) => {
      timers.push({ callback, delay, cleared: false });
      return timers.length;
    }) as unknown as typeof window.setInterval);
    vi.spyOn(window, "clearInterval").mockImplementation(((id: number) => {
      if (timers[id - 1]) timers[id - 1].cleared = true;
    }) as unknown as typeof window.clearInterval);
    homeServer(campaigns(3));
    renderApp("/");
    const pause = await screen.findByRole("button", { name: "Jeda foto" });
    function running() {
      return timers.filter((timer) => timer.delay === 6000 && !timer.cleared);
    }

    expect(heroPhotos()[0]).toHaveClass("opacity-100");
    await act(async () => running()[0].callback());
    expect(heroPhotos()[1]).toHaveClass("opacity-100");

    await act(async () => pause.click());
    expect(screen.getByRole("button", { name: "Putar foto" })).toBeInTheDocument();
    expect(running()).toHaveLength(0);
  });

  it("narrows the hero to a card and fades its copy as the page scrolls, and reverses", async () => {
    homeServer([]);
    renderApp("/");
    await screen.findByText("Cinta Yatim");
    const hero = document.querySelector("section") as HTMLElement;
    const media = hero.querySelector(".inverse-ground") as HTMLElement;
    expect(hero.style.height).toBe("145svh");

    // 1000px tall section in a 768px window: 232px of travel; scrolled through all of it.
    vi.spyOn(hero, "offsetHeight", "get").mockReturnValue(1000);
    const top = vi.spyOn(hero, "getBoundingClientRect");
    top.mockReturnValue({ top: -232 } as DOMRect);
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    expect(media.style.clipPath).toContain("round 28px");
    expect(media.style.transform).toBe("scale(1)");

    top.mockReturnValue({ top: 0 } as DOMRect);
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    expect(media.style.clipPath).toBe("inset(0px)");
    expect(media.style.transform).toBe("scale(1.06)");
  });

  it("lights only one program line", async () => {
    homeServer([]);
    renderApp("/");
    await screen.findByText("Cinta Yatim");

    const lines = screen.getAllByRole("listitem").filter((line) => line.className.includes("py-7"));
    const lit = lines.filter((line) => line.classList.contains("opacity-100"));
    expect(lines).toHaveLength(3);
    expect(lit).toHaveLength(1);
  });
});

describe("the header over the home", () => {
  it("is clear at the top and a dark glass pill past 500px of scroll", async () => {
    homeServer([]);
    renderApp("/");
    const header = await screen.findByRole("banner");
    expect(header).toHaveClass("bg-transparent");

    vi.spyOn(window, "scrollY", "get").mockReturnValue(520);
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    expect(header).toHaveClass("bg-black/40");
  });
});

describe("the fund-type accordion", () => {
  it("opens Zakat first", async () => {
    homeServer([]);
    renderApp("/");

    const panels = [
      ...(await screen.findAllByText(/^Lihat kampanye /)).map((link) => link.closest("details")),
    ];
    expect(panels.map((panel) => panel?.hasAttribute("open"))).toEqual([true, false, false, false]);
    expect(panels.every((panel) => panel?.getAttribute("name") === "jenis-dana")).toBe(true);
  });
});

describe("the campaign row's second click and its failures", () => {
  it("keeps the chips on screen while a fund type loads", async () => {
    const { gate, release } = closedGate();
    server.use(
      http.get("/api/v1/campaigns", async ({ request }) => {
        if (new URL(request.url).searchParams.get("fund_type") === "zakat") await gate;
        return listPage(campaigns(4));
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/");
    await screen.findByText("Pilih kebaikanmu hari ini");
    function section() {
      return within(document.getElementById("kampanye") as HTMLElement);
    }
    await userEvent.click(await section().findByRole("button", { name: "Zakat" }));

    expect(section().getByRole("button", { name: "Zakat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(document.querySelector("#kampanye [aria-busy=true]")).not.toBeNull();
    release();
  });

  it("keeps the cards when the next page fails to load", async () => {
    server.use(
      http.get("/api/v1/campaigns", ({ request }) => {
        if (new URL(request.url).searchParams.get("after"))
          return new HttpResponse(null, { status: 500 });
        return listPage(campaigns(4), "c2");
      }),
      http.get("/api/v1/updates", () => listPage([])),
      http.get("/api/v1/impact", () => HttpResponse.json(anImpact({ confirmed_donations: 0 }))),
    );
    renderApp("/");
    await screen.findByText("Pilih kebaikanmu hari ini");
    function section() {
      return within(document.getElementById("kampanye") as HTMLElement);
    }

    await userEvent.click(await section().findByRole("button", { name: "Muat lebih banyak" }));

    expect(await section().findByRole("button", { name: "Muat lebih banyak" })).toBeEnabled();
    expect(section().getByRole("heading", { name: "Kampanye 4" })).toBeInTheDocument();
    expect(screen.queryByText("Kampanye gagal dimuat.")).not.toBeInTheDocument();
  });

  it("shows the campaigns again in the row when three or fewer are open", async () => {
    homeServer(campaigns(2));
    renderApp("/");
    await screen.findByText("Pilih kebaikanmu hari ini");
    function section() {
      return within(document.getElementById("kampanye") as HTMLElement);
    }

    expect(await section().findByRole("heading", { name: "Kampanye 2" })).toBeInTheDocument();
  });
});
