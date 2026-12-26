# Portfolio

The site has six main pages, a page for each project and lesson, a privacy page and a 404 page. An admin screen edits the text.

| Page | What it holds |
|---|---|
| `/` | About you, and nothing else |
| `/work` | The projects as one moving picture, the process example and the Lab |
| `/life` | Hobbies, and what you do when you are doing nothing |
| `/books` | Your books, to read on the site |
| `/learn` | The learning center: one-minute ideas to play with, and the films of "Show the Working" (`src/content/films.ts`, `public/films`) |
| `/research` | Research and Innovation: your research, open questions, new ideas, and a form for people who want to join in |

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000.

## Change the content

Open http://localhost:3000/admin. The first time, it asks you to create your account. Changes appear on the site as soon as you save, and each item keeps its last 20 versions under "Versions".

You can edit the profile, contact details, biography, journey and interests, projects, engineering areas, technologies, Lab topics and the principles. The 3D scenes, camera positions and layout stay in the code:

| File | What it holds |
|---|---|
| `src/content/scenes.ts` | The six 3D scenes, their doorways and camera positions |
| `src/content/site.ts` | Portrait, panel colours and motto |
| `src/content/defaults.ts` | The text a new, empty database starts with |

## Add a book, a lesson or research

At http://localhost:3000/admin, under "Library":

- **Books:** choose "Create new", fill in the text and upload the PDF. Visitors read it page by page at `/books/its-address`, see "Books" below. Without a PDF, the book shows as "Coming soon".
- **One-minute ideas:** a title, two short sentences, one line to remember and something to try today. Choose a built-in animation, or add your own picture or video. `src/lib/ideas.ts` holds what visitors can do with each animation, and `src/lib/lessonVisuals.ts` draws them. The Learn page opens with a different idea each day. The four-step lessons that came before are in `tools/four-step-lessons.zip`.
- **Research and Innovation:** choose whether it is research (finding something out) or an innovation (making something new), then a title, the question and a summary. Optional: what you found so far, dated notes, who worked on it, a PDF and a link. "Looking for people to work with" adds a link that starts a message about it. The "Lab" questions are the first stars on this page, and also show on the Work page. The page is an invitation: its scenes and their words are in `src/components/Embers.tsx`, their shapes in `src/lib/emberShapes.ts`. `src/lib/embers.ts` draws the dots, in the white and lime of the home page. Earlier versions: `tools/research-stone-and-stars.zip`, `tools/old-research.zip`, `tools/research-with-text.zip` and `tools/project-embers.zip`.

PDF, PNG, JPEG, WebP, MP4 and WebM files are accepted. They are kept in `data/files` (or the folder set as `FILES_DIR`). People can open a file only while something visible on the site uses it. Hobbies are under "Hobbies and idle time".

## Books

Visitors never get the PDF. The server turns it into pictures of pages (`src/lib/bookPages.ts`), with your name faintly across each, and keeps them in `data/book-pages`. They can be made again, so they need no backup. A page is made when somebody first opens it. To make them all ahead of time, run `npm run pages` after uploading or replacing a book.

- `src/lib/pageTurn.ts` draws the book and bends the pages, and `src/components/Reader.tsx` holds the buttons.
- The pages cannot be selected, saved, dragged or printed, are sent scrambled, only go to the reader on this site, and are limited to 220 in ten minutes for one visitor. On the server, `x-forwarded-for` must be passed on for this too.
- The book closes itself when its window loses focus or the Windows key, Ctrl+Shift or PrintScreen is pressed, and stays closed until the reader clicks it. **No website can fully stop screenshots, above all on phones.** The name on each page is what remains.

## Logos in the journey

The logos are in `public/logos`. `src/content/logos.ts` matches each one to a stop by a word in its title, such as "Lyceum". To add one, put the picture in that folder and add a line there.

## The road so far (home page)

First `src/lib/cosmos.ts` shows the universe beginning and a star falling to Sri Lanka, with NASA satellite pictures in `public/earth`. The star lands as a seed, and a tree grows from it while the visitor scrolls: night, morning, rain, night, afternoon and sunset. With reduced motion, visitors see a plain list.

- `src/lib/journey.ts` ties the scrolling to the scene and the words, `tree.ts` draws the tree and its weather, and `treeShape.ts` makes its branches and leaves.
- Stops added in the admin appear by themselves, spread over the life of the tree.
- The line under each stop, the moments between them and the closing "21 years" (**change it each year**) are in `src/content/tree.ts`.
- Logos are in `src/content/logos.ts`. They have no box, so use light versions with a clear background.
- Bark and soil are from Poly Haven and the leaves from ambientCG, all CC0, so no credits are needed.
- Three earlier versions are kept in `tools`: `old-road.zip` (3D buildings and people), `road-of-light.zip` (night drive) and `mountain-climb.zip` (Sri Pada in photographs).

The Colombo photograph on the Life page (`public/life/city-*.webp`) is "Park and Skyscrapers around Beira Lake in Colombo in Sri Lanka at Night" by Thilina Alagiyawanna, Wikimedia Commons, CC0.

## Must Read

The words of `/must-read` are in `src/content/mustRead.ts`. Put *stars* around the words that should stand out. `src/lib/dusk.ts` turns one photograph into the next through mist, and brightens the light while "Press and hold" is held. The form at the end arrives under "Messages" in the admin, like the others. With reduced motion, each part simply has its photograph behind it.

The photographs (`public/must-read`) are from Wikimedia Commons under CC BY-SA 4.0. **Their licence asks for the credits at the bottom of that page, so keep them** and update them in the same file if you change a photograph.

## Only a spark (/only-a-spark)

What Sanuga understood from exploring Buddhism. It is not in the menu: the way in is the quiet door at the end of Must Read. The words, and what the light does behind each of them, are in `src/content/spark.ts`. Every drawing is one line in `src/lib/sparkShapes.ts`, and `src/lib/spark.ts` moves the light along it. With reduced motion, only the words are shown.

The picture at the top (`public/spark`) came from Pinterest, chosen by Sanuga. **Its maker and licence are not known, so check them before the site goes online.** Keep words off the statue. The earlier photograph, the Samadhi Buddha in Anuradhapura by Bandara00007 (Wikimedia Commons, CC BY-SA 4.0, needs that credit on the page), is in `tools/samadhi-hero`.

The books it grew from are all rights reserved, so they are kept in `private` and are only credited with a link. Ask Buddothpado before sharing the files or quoting long parts.

## Live 3D scenes

The Work page draws six of its eight objects live, from `src/live`. CRM and task management are still pictures. The `flow` illustration is spare: choose it for any project in the admin. Each has its own file, `words.ts` holds what they say, and `worker.ts` draws them all on two shared surfaces, away from the page's main thread so scrolling stays smooth. `engine.ts` connects it to the page. Their cameras match the still pictures, which are shown instead for reduced motion, data saving, weak devices or if 3D fails. To compare them in preview, open http://localhost:3000/?still.

## Publish on GitHub Pages

`npm run publish:pages` builds a copy of the site from what is in your admin now, and sends it to the `gh-pages` branch. It appears at https://sanuxx.github.io/Portfolio after a minute or two. Add `-- --local` to only build it, in `.static/out`.

GitHub Pages can only serve files. The copy has no admin and no forms. Visible books can be read there in full. Their pages are scrambled, but without a server nothing stops a determined person from collecting them. Hide a book in the admin to keep it off. The PDFs are never published. It is a first home: the full site needs a server that runs Node.js. `src/lib/hosting.ts` says which of the two is being built. Run the command again after every change in the admin.

## The admin screen

- Settings are in `src/payload.config.ts` and `src/admin`.
- `.env` holds `PAYLOAD_SECRET`, a random text of at least 32 characters that protects logins. Keep it private and use a different one on the server.
- `data/portfolio.db` holds all content and your account. **Back it up**, and never publish it. Stop the site before copying it, or copy the `-wal` and `-shm` files next to it as well.
- `npm run dev` and `npm run build` prepare the database first. On its own, that step is `npm run db`.
- After changing fields in `src/admin`, run `npm run payload -- generate:types` and `npm run payload -- migrate:create`.
- On a live server, creating the first account only works while `ADMIN_SETUP=1` is set. Create the account, then remove it.
- "Questions for the sky" (Inbox) holds the questions visitors add at `/research`. Tick "Show in the sky" to publish one. The sparks, the pairs of "What do you bring?" and the working steps are under "Working together".
- Everything sent with the contact forms arrives under "Messages", with the sender's WhatsApp number and a "Reply on WhatsApp" button. They are not emailed yet, so check there. The spam limits are in `src/lib/contact.ts` and `src/lib/stars.ts`: 5 an hour from one visitor and 60 an hour in total. On the server, the web server in front of the site must pass on `x-forwarded-for`, or all visitors share one limit.
- Password reset emails need an email service, which is not set up yet. Until then, keep your password in a password manager.

## Before going online

- Set `SITE_URL=https://your-address` in `.env`, then build. Search engines, shared links and the secure-connection rule use it.
- Run `npm run backup` once a day on the server. It keeps the newest 14 copies in `data/backups`, or in the folder set as `BACKUP_DIR`. Uploaded files are copied to `files` inside that folder. Copy the folder to another machine too.
- To restore: stop the site, move `portfolio.db`, `portfolio.db-wal` and `portfolio.db-shm` out of `data`, copy a backup in as `portfolio.db`, and start the site. Copy the contents of the backup's `files` folder into `data/files`.
- `src/app/(site)/opengraph-image.png` is the picture shown when a link is shared.

## Placeholders

Placeholders show when `NEXT_PUBLIC_PREVIEW=1`, which `npm run dev` sets for you. A normal `npm run build` leaves them out.

## Where things are

- `src/components/Orbit.tsx`: the portrait and the glass panels
- `src/components/revealPortrait.ts`: the cursor reveal
- `src/components/Journey.tsx`: schools, university, work and other interests
- `src/components/Work.tsx`: the project scenes, each opening through an object in the one before. The doorway positions are `door` in `src/content/scenes.ts`
- `src/components/ScrollStory.tsx`: the dive into the portrait and the closing network
- `src/components/Reveal.tsx`: the principles film, directed by scrolling
- `src/lib/airflow.ts`: the wind tunnel air
- `src/components/ParticleField.tsx`: the 3D scene and particle network
- `src/app/(site)/work/[slug]/page.tsx`: the project pages. `Walkthrough.tsx` moves the camera and `NextProject.tsx` is the doorway to the next one
- `tools/illustrations`: the 3D scenes behind the project illustrations, saved to `public/work` (`wide` makes the widescreen versions). It also renders the film, saved to `public/film`
- `src/ink`: the paint in "Technology is the medium". `engine.ts` moves the water and picks a quality level that the device can keep up with, and `shaders.ts` lights the paint
- `src/app/(site)/globals.css`: colours, type and layout

## Change the portrait

Use a photo with a plain background. The four numbers are the area to keep: left, top, width and height in pixels.

```
node scripts/cutout.mjs "photo.jpg" public/portrait.webp 270 130 740 600
```
