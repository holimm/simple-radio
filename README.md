# SimpleRadio 🎶

SimpleRadio is a focus-friendly music player that plays lo-fi, chillhop, and study streams from YouTube. The home screen is an animated backdrop built from the station you last played. The player keeps the current stream full-bleed behind the controls, so the page stays usable while you study, work, or leave it on in the background.

## How it works

The app has two pages.

**Home** (`/`) shows the blurred artwork of the station the player will open on, with warm light drifting across it and an equalizer along the bottom, all animated with GSAP. A quiet rain bed plays underneath; the headphone icon toggles it, and the equalizer livens up while the sound is on. **Start listening** settles the backdrop onto that artwork and opens the player on the same picture, so the two pages join without a cut to black.

**Player** (`/MusicStreamer`) loads the selected YouTube video through [react-player](https://github.com/cookpete/react-player) and hides the YouTube controls. The stream is the background. The interface is one frame over it: the station list and a controller bar in dark glass, with the now-playing title and artwork set directly on the video. On wide screens the list is a sidebar and the bar runs along the bottom; on phones the title, the list, and the bar stack.

Until a station has started, its blurred artwork stands in for the video, which hides YouTube's own idle and loading screens.

Playback starts muted. Browsers block autoplay with sound, so the player shows a white **Unmute** button next to the volume slider until you press it (or press `M`). On the home page, use the headphone icon.

## Features

- **Now playing**: the station's YouTube thumbnail as artwork, the station name as the title, and a link out to the stream on YouTube. Once a station has played, the YouTube channel and video title appear under the name, and live streams get a **LIVE** badge.
- **Transport**: a large play/pause button with previous and next beside it. Previous and next wrap around the list. A ring spins around the play button while a station is connecting or buffering.
- **Volume**: a mute button and a slider. Changing the volume to zero mutes the stream.
- **Playlist**: every station with its thumbnail. The current station is highlighted, carries an equalizer mark that moves while audio is playing, and is scrolled into view when it changes.
- **Ambience mixer**: rain and waves, mixed in as separate looping YouTube videos, plus a brightness overlay that darkens the video without changing the audio. Each slider is independent of the station volume. The mixer sits in the controller bar, quieter than the transport; on phones and short landscape screens it opens from the sliders button in the bar.
- **Progress for recordings**: stations that are ordinary videos show elapsed and total time. Live streams never do, and there is no seek bar.
- **Failed stations**: if YouTube cannot play a station, the now-playing area says so and offers **Next station** and **Retry**. The transport and playlist keep working.
- **Remembered settings**: the last station, the volume, and the rain, waves, and brightness levels are kept in `localStorage`. The player still opens paused and muted.
- **Media keys**: the page publishes the station name and artwork through the Media Session API and handles play, pause, previous, and next. The audio itself plays inside YouTube's embedded frame, so some browsers send hardware keys to that frame instead of the page.
- **Paused state** with a particle field on large screens. Particles stay off when the stream is playing, when the viewport is small, when the user prefers reduced motion, or on a constrained device or connection.
- **Page transitions** between home and the player, animated with GSAP. Going in, the home backdrop becomes the player's first frame; coming back, the player fades through black. Reduced-motion preferences skip the animation and jump straight to the next page.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play or pause |
| `←` / `→` | Previous or next station |
| `↑` / `↓` | Volume up or down |
| `M` | Mute or unmute |

Shortcuts are ignored while focus is in a slider or text field, so the arrow keys still move the slider you are on. `Space` on a focused button presses that button.

Older routes still land in the right place: `/SimpleRadio` redirects to `/`, and `/SimpleRadio/MusicStreamer` redirects to `/MusicStreamer`.

## Stack

- [Next.js](https://nextjs.org/) 16 (App Router)
- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [GSAP](https://gsap.com/) for the home backdrop, entrances, channel changes, and page transitions
- [react-player](https://github.com/cookpete/react-player) for the station and the rain and waves layers
- [tsParticles](https://particles.js.org/) for the paused particle field

## Project layout

```text
app/                  routes and global styles
  page.tsx            home
  MusicStreamer/      player route
components/features/  home screen, player, video, and ambience
  home/               animated home backdrop
  player/             now playing, transport, playlist, ambience mixer
components/layout/    layout primitives
components/ui/        buttons, sliders, particles
hooks/                keyboard shortcuts, media session, particle field
lib/                  GSAP setup, page transition flag, saved settings, stations
RadioList.json        station catalog
public/image/         icons
```

## Development

Install dependencies, then start the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |

YouTube playback needs a network connection. Embedded players can fail in browsers that block third-party cookies or YouTube itself.
