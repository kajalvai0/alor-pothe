# আলোর পথে সফর — Alor Pothe Sofor

A universal, bilingual (**Bangla & English**) Islamic heritage, classical science, and universal ethics quiz & study portal backed by **Firebase Firestore**, **Firebase Authentication**, and a **Built-In Admin Studio**.

## Key Features
- **Interactive Home Page Slideshow**: Auto-advancing, keyboard/touch-accessible slideshow with customizable slides and CTAs.
- **Built-in Admin Studio**: Sign in with your authorized Google account (`tayebkjl@gmail.com` or added admin UIDs) to customize:
  - Header menu labels, brand title, hero copy, and footer attribution/notes
  - Interactive slideshow banners and actions
  - Quiz sectors / categories (add, edit, hide, or remove)
  - Full bilingual quiz question bank (options, hints, explanations, references)
  - 1st, 2nd, and 3rd Place Prizes & Rewards + Leaderboard moderation
- **Firebase Persistence**: Real-time Firestore sync across devices with hardened `firestore.rules`.
- **Universal Learning Tools**: Timed & relaxed study modes, 50/50 aid, hints, Flashcard & Reading List Library, Light/Dark themes, Web Audio API chimes, and downloadable PNG + printable certificates.

## Deploying to GitHub & Vercel
1. Push this repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com/) (`npm run build`, output directory `dist`). `vercel.json` is pre-configured for SPA routing.
3. In the [Firebase Console](https://console.firebase.google.com/) under **Authentication → Settings → Authorized domains**, add your deployed `*.vercel.app` (or custom) domain so Admin Google Sign-In works in production.
