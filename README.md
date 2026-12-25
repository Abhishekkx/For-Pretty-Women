# For-Pretty-Women

Hand picked for pretty women: a fashion site where every piece has a short code. Someone sees a code in a video, types it here, and goes to the store to buy.

Products are added in a separate project, [For-Pretty-Women-Admin](https://github.com/Abhishekkx/For-Pretty-Women-Admin).

## Run it

    npm install
    npm run dev        # http://localhost:5173

Copy `.env.example` to `.env` and set `VITE_FIREBASE_PROJECT_ID` to show the live products. Leave it empty to show made-up samples.

## Put it online

    npm run build
    firebase deploy --only hosting --project YOUR_PROJECT_ID

## Where things are

| Folder | What's in it |
| --- | --- |
| `src/pages` | Home, Explore, Shop, Piece, Saved, About |
| `src/components` | cards, buttons, code finder, footer |
| `src/ribbon` | the 3D satin ribbon on Explore |
| `src/data/catalog.ts` | the one place products are loaded |
| `src/styles` | colours, type and layout |

Built with React, TypeScript, Vite and three.js.
