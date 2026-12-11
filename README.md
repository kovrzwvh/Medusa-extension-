# Medusa Discovery

A MySpoti extension for catalogue discovery and screen content. It is **not** an audio source or download provider.

## Features

- Adds Spotify Home-feed shelves when the account exposes them.
- Adds unified Search sections for songs, artists and playlists.
- Adds a song-radio shortcut card for the first matching song.
- Optionally adds liked songs and the user's own playlists to Home.
- Applies a dark Medusa palette and hides the built-in Home DJ card.
- Leaves playback and downloads to separately installed `audio.source` and `download.source` extensions.

## Install

Install `extension.zip` from MySpoti's Extensions screen. Sign in to Spotify for Spotify catalogue and personal-library content. Keep your preferred audio and download extensions enabled.

## Important API limitation

The current MySpoti extension API exposes additive `home.sections` and `search.provide` hooks and read access to the Spotify library. It does **not** expose a Library-screen replacement hook. Therefore this release adds library-aware shelves to Home; it does not replace the native Library screen. Replacing that screen requires a host-app Kotlin change or a future MySpoti API hook.

## Permissions

- `home.sections`: add Home blocks.
- `search.provide`: add Search blocks.
- `spotify.catalog`: read Spotify search, Home feed and radio catalogue.
- `library.read`: read liked songs and owned playlists.
- `ui.style`: apply declared look settings.

No network host permission is requested. No audio or download action is requested.
