# Alhijrah Peduli — demo

A clickable demo of the donation site and its admin. There is no server and no database: the
site's API is answered from your own browser's storage, so what you do here stays on your device.
**Reset** (bottom right) starts the data over.

- **Site**: browse campaigns, donate by transfer, send a proof of transfer.
- **Admin**: `/admin/masuk` — the sign-in page shows the demo account. Review donations, create
  campaigns, post updates with photos.

All names, donors and amounts are made up.

## Run it

```
npm ci
VITE_DEMO=1 npm run dev        # http://localhost:5173
VITE_DEMO=1 VITE_BASE=/<repo>/ npm run build
```

`.github/workflows/pages.yml` builds it with the repository's name as the base path and publishes
to GitHub Pages (Settings → Pages → Source: GitHub Actions). The in-browser API lives in
`src/demo/` and is only active when `VITE_DEMO` is set.

## Photo credits

Campaign photos are from Unsplash, used under its licence: Andrew Itaga, bill wegener,
Lisa Marie Theck and Doug Linstedt.

| File | Photographer | Unsplash |
|---|---|---|
| `children_by_a_water_pump.jpg` (cropped) | Andrew Itaga | https://unsplash.com/photos/e0N0tpl26EU |
| `children_in_window.jpg` | bill wegener | https://unsplash.com/photos/7MD4DR9jbP0 |
| `children_walking_down_the_road.jpg` | Lisa Marie Theck | https://unsplash.com/photos/RP9V_IWJO-0 |
| `children_at_a_public_water_tap.jpg` | Lisa Marie Theck | https://unsplash.com/photos/_kSTP9m0KIw |
| `children_in_school.jpg` | Doug Linstedt | https://unsplash.com/photos/jEEYZsaxbH4 |
| `boy_at_a_school_desk.jpg` | bill wegener | https://unsplash.com/photos/LqOO5Ko0zSo |
