# Medusa Discovery

A MySpoti extension that adds Spotify catalogue discovery to Home and Search. It is not an audio source or download provider.

## Features

- Adds Spotify Home-feed shelves when the account exposes them.
- Adds Search sections for songs, artists and playlists.
- Adds a song-radio shortcut card for the first matching song.
- Adds liked songs and the user's own playlists to Home when available.

## Install

Add this repository in MySpoti's Extensions → Repositories screen:

`https://raw.githubusercontent.com/kovrzwvh/Medusa-extension-/main/index.json`

Then find **Medusa Discovery** in the extension store and install it. The repository uses MySpoti's GitHub repository packaging: MySpoti downloads the repository archive and extracts only the root `manifest.json`, `main.js`, and allowed package files.

Sign in to Spotify for catalogue and personal-library content. Keep your preferred audio and download extensions enabled.

## API limitations

The extension adds content through the `home.sections` and `search.provide` hooks. It does not replace the built-in Library screen, provide audio playback, or download audio.

## Requested actions

- `home.sections`: add Home blocks.
- `search.provide`: add Search blocks.
- `spotify.catalog`: read Spotify catalogue, Home feed, search and radio data.
- `library.read`: read liked songs and owned playlists.
- `notify`: show a short message when a radio shortcut is tapped.
