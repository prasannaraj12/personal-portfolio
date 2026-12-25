# Unit PR-12: the 3D desk

A static page, no build step. three.js and GSAP load from a CDN. It is the site's home page: `next.config.ts` rewrites `/` to `public/desk/index.html`. The previous portfolio is on the `old-portfolio` branch.

| To change | Edit |
|---|---|
| Words, links, projects, experience, hackathons | `js/content.js` |
| Laptop stickers | `js/stickers.js` |
| The playable project demos | `js/demos.js`, `css/projects.css` |
| Paper notes, ID card, phone, can labels | `js/papers.js` |
| 3D objects and lighting | `js/desk.js` |
| Clicks, camera, layout on wide and tall screens | `js/main.js` |
| The first-visit tour | `js/guide.js` |

Run it with `npm run dev`, then open http://localhost:3000.

The project demos use made-up data to show each idea. They are not the real systems.

Icons: simple-icons (CC0), Font Awesome Free (CC BY 4.0), Lobe Icons (MIT). Logos belong to their owners.
