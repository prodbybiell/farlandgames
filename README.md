# FarlandGames

Create a modern web gaming portal called "FarlandGames", inspired by the layout and user experience of CrazyGames. The database and game catalog must start **completely empty** (zero pre-populated or mock games). No games should ever appear on the home page or search unless an admin explicitly uploads and publishes them.

### 1. Visual Identity, Theme & Language Support

- **Theme Toggle (Dark / Light Mode):** Include a sleek Sun/Moon toggle button in the top header. Default to Dark Mode (deep dark background `#0F111A`, cards in `#1A1D2D`, vibrant purple `#6C5CE7` and cyan accents), with a clean, high-contrast Light Mode alternative (`#F4F6FB` background, white cards `#FFFFFF`, keeping the purple `#6C5CE7` accents). Persist theme preference in `localStorage`.

- **Language Switcher (EN / PT):** Include a language selector (`EN` / `PT`) in the top header that dynamically translates all UI elements, navigation menus, buttons, empty states, and admin labels between English and Portuguese. Persist language preference in `localStorage`.

- **Fixed Top Header:** "FarlandGames" logo on the left, functional live search bar in the center (filters published games in real time), Theme toggle, Language switcher, and Login/Profile buttons on the right (plus an "Admin Panel" button visible exclusively to admins).

- **Collapsible Left Sidebar:** Navigation menu with "Home", "Recently Played", and categories.

- **Main Home Screen:**

  - Top section: **"Recently Played"** (displays the last games opened by the user; hidden or showing a subtle empty state if no history exists).

  - Main game grid. Because the catalog starts completely empty, it must display a clean, friendly empty state message (e.g., *"No games published yet. Check back soon!"* / *"Nenhum jogo publicado ainda. Volte em breve!"*).

  - Game cards with 16:9 thumbnail, title, category badge, and smooth hover zoom effect.

### 2. Authentication & Role-Based Access Control (Admins Only)

- Set up Email/Password authentication.

- Create a `user_roles` table supporting `admin` and `user` roles.

- The first registered user (or a specific email configured in the database) should be assigned the `admin` role.

- **Strict Security Rule:** Only users with the `admin` role can access the `/admin` route to add, edit, or delete games. Regular users and guests can only browse and play published games. Enforce this via Row-Level Security (RLS) policies.

### 3. Admin Panel (`/admin`) & Game Upload System

Create a complete management dashboard for admins to add new games with the following fields:

- **Game Title** (text)

- **Description / Controls Instructions** (textarea)

- **Category** (select dropdown)

- **Cover Image / Thumbnail** (file upload to Storage or direct image URL)

- **Game Source Type** (radio/tab switch between two options):

  1. **External Link (URL/Embed):** Input field to paste a game URL (e.g., itch.io, GitHub Pages, web embed URL) loaded inside an `<iframe>`.

  2. **Upload `.html` File:** File uploader accepting standalone `.html` game files, uploading them to Storage with the proper `text/html` content-type, and rendering them inside the site's player.

- Table/list of existing games in the admin panel with Edit and Delete actions.

### 4. Game Player Page (`/play/:id`) & Recently Played Logic

- Clicking a game card opens `/play/:id` featuring a large centered 16:9 game player (`<iframe>`), a working **Fullscreen** toggle button, game title, category, and description underneath.

- **"Recently Played" Tracking:** Whenever a user opens a game page, record that game in their recently played history (using `localStorage` for guests and syncing with a database table for logged-in users), keeping up to the 10 most recent games ordered from newest to oldest.

### 5. Footer & Game Submission Credits

- **Footer Section:** At the very bottom of every page, include a clean footer with copyright ("© FarlandGames") and a **Credits / Game Submission** section.

- **Submission Notice:** Display a clear message inviting developers/players to submit games for evaluation (e.g., *"Want to submit your game? Send it via email for review, and if approved, it gets featured on the site!"* / *"Quer enviar o seu jogo? Mande por e-mail para avaliação e, se aprovado, ele entra no site!"*).

- **Contact Email:** Include a clickable mailto link with a placeholder e-mail (e.g., `contato@farlandgames.com` or `your-email@example.com`) so users can easily copy it or click to send their games.

Set up the database tables, storage buckets, and RLS policies so everything works seamlessly end-to-end with an initially empty catalog.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://farlandgames.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/115e606f-7b26-4526-9732-a2b50ddb81e2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
