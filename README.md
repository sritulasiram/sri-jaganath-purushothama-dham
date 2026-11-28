# Sri Jaganath Purushothama Dham — 3D House Model

An interactive 3D model of a 25′ × 50′ single-storey house on Lot PT117012. It runs in the browser with [three.js](https://threejs.org/) and is hosted on GitHub Pages.

**Live site:** https://sritulasiram.github.io/sri-jaganath-purushothama-dham/

## Features

- Orbit, zoom and pan around the house (mouse, trackpad or touch)
- **Rooms** panel: jump to the Porch, Living, Prayer, Guest room, Dining, Kitchen, Pantry, Bedroom 2 or Balcony, or the Annex rooms (Dressing, Store, Bath)
- **View** toggles: roof, room labels (hidden by default) and a top-down plan view
- **Openings** toggles: gate, doors and windows, with animation
- Day / night lighting with room lights, and a reset-view button
- **Walk inside** in first person (WASD / arrow keys, or the on-screen pad on touch devices; Esc to exit)
- Keyboard shortcuts: `R` roof, `L` labels, `T` plan view, `N` night, `E` walk, `Esc` exit
- Responsive: panels on desktop, a bottom tab bar with sheets on phones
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
├── .github/workflows/
│   └── deploy.yml           # Deploys to GitHub Pages on every push to main
├── .nojekyll                # Serve files as-is (skip Jekyll processing)
└── .gitignore
```

There's no build step. three.js r128 and OrbitControls load from the jsDelivr CDN.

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
