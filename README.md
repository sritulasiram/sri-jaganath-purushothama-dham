# Sri Jaganath Purushothama Dham — 3D House Model

An interactive 3D model of a 25′ × 50′ single-storey house on a private plot. It runs in the browser with [three.js](https://threejs.org/) and is hosted on GitHub Pages.

**Live site:** https://sritulasiram.github.io/sri-jaganath-purushothama-dham/

## The page

A scrolling, Apple-style page that matches the portfolio design: a hero, the live 3D model in a rounded card, short chapters whose buttons drive the model, a room grid, one dark band and a tech list. It follows the visitor's light or dark setting. Add `?embed` to the URL to get just the model filling the frame, for use in an iframe.

The model starts inactive so the page scrolls normally over it. Click or tap it to orbit, pan and zoom, and press `Esc` or click outside to release it. Walk mode goes full screen.

## Features

- Orbit, zoom and pan around the house (mouse, trackpad or touch)
- **Rooms** panel: jump to the Porch, Living, Prayer, Bedroom 1, Dining, Kitchen, Pantry, Bedroom 2 or Balcony, or the Annex rooms (Dressing, Store, Bath)
- **View** toggles: roof, room labels (hidden by default) and a top-down plan view
- **Openings** toggles: gate, doors and windows, with animation
- Day / night lighting with room lights, and a reset-view button
- **Walk inside** in first person (WASD / arrow keys, or the on-screen pad on touch devices; Esc to exit)
- Keyboard shortcuts: `R` roof, `L` labels, `T` plan view, `N` night, `E` walk (press again, or `Esc`, to exit)
- Responsive: panels on desktop, a bottom tab bar with sheets on phones
- Keyboard shortcuts apply once the model has been clicked, so they never clash with page scrolling
- Light and dark colour schemes that follow your system setting

## Project structure

```
.
├── index.html               # Page markup and UI controls
├── 404.html                 # Not-found page for GitHub Pages
├── favicon.svg
├── assets/
│   ├── css/style.css        # Layout, controls and theme tokens (light/dark)
│   └── js/
│       ├── house.js         # three.js scene: geometry, lighting, camera, walk mode
│       └── ui.js            # Panels, sheets and help (no 3D logic)
│   ├── vendor/              # three.js r128 + OrbitControls (self-hosted)
│   ├── fonts/               # Inter variable woff2 (latin)
│   └── og.png               # Link-preview image
├── scripts/check.sh         # Static checks run in CI (syntax, no external refs, files exist)
├── .github/workflows/
│   └── deploy.yml           # Runs checks on PRs and pushes; deploys to GitHub Pages from main
├── .nojekyll                # Serve files as-is (skip Jekyll processing)
└── .gitignore
```

There's no build step and no third-party requests: three.js r128, OrbitControls and the Inter font are vendored in `assets/vendor/` and `assets/fonts/`, and a Content-Security-Policy restricts the page to its own files. The scene renders on demand, so it uses almost no GPU while idle, and a message is shown if WebGL isn't available.

## Run locally

Any static file server works. From the repo root:

```bash
python3 -m http.server 8000
# or
npx serve .
```

Then open <http://localhost:8000>.

## Deploy to GitHub Pages

1. Create an empty repository on GitHub (no README, so the first push doesn't conflict).
2. Push this project:

   ```bash
   git add .
   git commit -m "Initial commit: 3D house model site"
   git branch -M main
   git remote add origin https://github.com/sritulasiram/sri-jaganath-purushothama-dham.git
   git push -u origin main
   ```

3. On GitHub, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
4. The **Deploy to GitHub Pages** workflow runs on every push to `main`. You can also start it by hand from the **Actions** tab. The site URL appears in the workflow summary.

Only the site files (`index.html`, `404.html`, `favicon.svg`, `assets/`) are published. Repo files such as this README stay out of the deployed site.

### Custom domain (optional)

Add a `CNAME` file containing your domain (for example `dham.example.com`) at the repo root, add `CNAME` to the `cp` line in `.github/workflows/deploy.yml`, and point a DNS `CNAME` record at `<your-username>.github.io`.

## Editing the model

All geometry lives in [assets/js/house.js](assets/js/house.js). Dimensions are in feet: the house footprint spans x = 0–25 and z = 0–50. Materials and colours are defined in the `mat` object near the top of the file; the palette uses sandstone-ochre walls on a deep red base, in the style of Puri temples.

## Browser support

Any current browser with WebGL: Chrome, Edge, Firefox, Safari, and mobile Safari/Chrome.
