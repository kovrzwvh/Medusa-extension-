/* Medusa Discovery — catalogue and UI extension only. No audio or download provider. */
(function () {
  'use strict';

  function limit() {
    var n = Number(myspoti.settings.get('feedLimit') || 10);
    return Math.max(5, Math.min(20, isFinite(n) ? Math.floor(n) : 10));
  }
  function arr(v) {
    if (Array.isArray(v)) return v;
    if (!v || typeof v !== 'object') return [];
    if (Array.isArray(v.items)) return v.items;
    if (Array.isArray(v.results)) return v.results;
    if (Array.isArray(v.tracks)) return v.tracks;
    if (Array.isArray(v.artists)) return v.artists;
    if (Array.isArray(v.playlists)) return v.playlists;
    if (Array.isArray(v.albums)) return v.albums;
    return [];
  }
  function uriOf(x, kind) {
    if (!x || typeof x !== 'object') return '';
    var u = x.uri || x.playableUri || (x.item && x.item.uri) || '';
    if (!u && x.id) u = 'spotify:' + kind + ':' + x.id;
    return typeof u === 'string' && u.indexOf('spotify:' + kind + ':') === 0 ? u : '';
  }
  function imageOf(x) {
    if (!x || typeof x !== 'object') return null;
    var images = x.images || (x.album && x.album.images) || (x.cover && [x.cover]) || [];
    if (Array.isArray(images) && images.length) {
      var im = images[0];
      if (typeof im === 'string') return im;
      if (im && typeof im.url === 'string') return im.url;
    }
    return x.imageUrl || x.image || null;
  }
  function titleOf(x) { return String((x && (x.name || x.title)) || 'Untitled').slice(0, 80); }
  function subtitleOf(x) {
    if (!x) return '';
    if (typeof x.artist === 'string') return x.artist;
    if (Array.isArray(x.artists)) return x.artists.map(function (a) { return a.name || ''; }).filter(Boolean).join(', ');
    return String(x.subtitle || x.description || x.ownerName || '').slice(0, 80);
  }
  function items(values, kind) {
    return arr(values).map(function (x) {
      var uri = uriOf(x, kind);
      if (!uri) return null;
      return { uri: uri, title: titleOf(x), subtitle: subtitleOf(x) || null, image: imageOf(x) };
    }).filter(Boolean).slice(0, 50);
  }
  function safeCall(fn, fallback) {
    try { return fn(); } catch (e) { myspoti.log('Discovery:', String(e)); return fallback; }
  }
  function section(title, subtitle, block) {
    if (!block) return null;
    return { type: 'section', title: title, subtitle: subtitle || null, blocks: [block] };
  }
  function radioCard(track) {
    var uri = uriOf(track, 'track');
    if (!uri) return null;
    return { type: 'card', title: 'Start a radio', subtitle: titleOf(track), image: imageOf(track), action: 'radio:' + uri };
  }

  myspoti.provide('home', function () {
    var n = limit(), out = [];
    var feed = safeCall(function () { return myspoti.spotify.home.feed('ALL', n); }, null);
    var shelves = feed && (feed.shelves || feed.sections || feed.items) || [];
    shelves.slice(0, 5).forEach(function (s) {
      var title = titleOf(s);
      var raw = s.items || s.contents || s.tracks || [];
      var tracks = items(raw, 'track');
      var playlists = items(raw, 'playlist');
      var artists = items(raw, 'artist');
      var kind = tracks.length ? 'tracks' : (playlists.length ? 'playlists' : (artists.length ? 'artists' : null));
      if (kind) out.push(section(title, s.subtitle || s.description, { type: kind, title: title, items: kind === 'tracks' ? tracks : (kind === 'playlists' ? playlists : artists) }));
    });

    if (myspoti.settings.get('showLiked') !== false) {
      var liked = safeCall(function () { return myspoti.spotify.library.likedTracks(0, n); }, null);
      var likedItems = items(liked, 'track');
      if (likedItems.length) out.push(section('Liked songs', 'Your saved music', { type: 'tracks', title: 'Liked songs', items: likedItems }));
    }
    if (myspoti.settings.get('showPlaylists') !== false) {
      var mine = safeCall(function () { return myspoti.spotify.playlists.mine(); }, null);
      var own = items(mine, 'playlist');
      if (own.length) out.push(section('Your playlists', 'Made and collected by you', { type: 'playlists', title: 'Your playlists', items: own }));
    }
    if (!out.length) {
      out.push({ type: 'text', style: 'caption', text: 'No discovery shelves are available yet. Sign in to Spotify and enable the required catalogue and library permissions, or refresh Home.' });
    }
    return out.filter(Boolean).slice(0, 10);
  });

  myspoti.provide('search', function (input) {
    var q = String((input && input.query) || '').trim();
    if (!q) return [];
    // The current public extension API exposes audio-source and download-source hooks,
    // but no cross-extension catalogue-search hook. Do not silently substitute Spotify
    // catalogue results when the user expects results from installed Medusa providers.
    return [{
      type: 'text',
      style: 'caption',
      text: 'Provider-based search is not available through the current Medusa extension API yet. This extension will not show Spotify-only results as if they came from your installed audio providers.'
    }];
  });

  myspoti.provide('tap', function (input) {
    var action = String((input && input.action) || '');
    if (action.indexOf('radio:') !== 0) return null;
    var seed = action.substring(6);
    if (seed.indexOf('spotify:track:') !== 0) return null;
    var radio = safeCall(function () { return myspoti.spotify.extras.radio(seed); }, null);
    if (radio) myspoti.notify('Radio is available in Spotify. Open the song to start its radio.');
    else myspoti.notify('Could not load this song radio.');
    return null;
  });
})();
