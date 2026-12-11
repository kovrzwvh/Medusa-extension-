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
    return v.items || v.results || v.tracks || v.artists || v.playlists || v.albums || [];
  }
  function safeCall(fn, fallback) {
    try { return fn(); } catch (e) { myspoti.log('Discovery:', String(e)); return fallback; }
  }
  function titleOf(x) { return String((x && (x.title || x.name)) || 'Untitled').slice(0, 80); }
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
  function subtitleOf(x) {
    if (!x) return '';
    if (typeof x.subtitle === 'string') return x.subtitle;
    if (typeof x.artist === 'string') return x.artist;
    if (Array.isArray(x.artists)) return x.artists.map(function (v) { return v.name || ''; }).filter(Boolean).join(', ');
    return String(x.description || x.ownerName || '').slice(0, 80);
  }
  function kindOf(uri) {
    if (typeof uri !== 'string') return '';
    var match = /^spotify:(track|album|playlist|artist):/.exec(uri);
    return match ? match[1] : '';
  }
  function itemOf(x, forcedKind) {
    if (!x || typeof x !== 'object') return null;
    var uri = x.uri || x.playableUri || (x.item && x.item.uri) || '';
    var kind = forcedKind || kindOf(uri);
    if (!kind && x.id) kind = 'track';
    if (!uri && x.id && kind) uri = 'spotify:' + kind + ':' + x.id;
    if (!kind || kindOf(uri) !== kind) return null;
    return { uri: uri, title: titleOf(x), subtitle: subtitleOf(x) || null, image: imageOf(x) };
  }
  function blockItems(values, kind) {
    return arr(values).map(function (x) { return itemOf(x, kind); }).filter(Boolean).slice(0, 12);
  }
  function addShelf(out, title, subtitle, values) {
    var groups = { tracks: [], albums: [], playlists: [], artists: [] };
    arr(values).forEach(function (x) {
      var item = itemOf(x);
      if (item) groups[kindOf(item.uri) + 's'].push(item);
    });
    ['tracks', 'albums', 'playlists', 'artists'].forEach(function (kind) {
      if (groups[kind].length) out.push({
        type: 'section', title: title, subtitle: subtitle || null,
        blocks: [{ type: kind, title: title, items: groups[kind].slice(0, 12) }]
      });
    });
  }

  // A YouTube Music-inspired discovery layout: greeting, quick picks, listening shelves,
  // and personal library rows. It uses Medusa's native blocks, not a copied YT Music interface.
  myspoti.provide('home', function () {
    var n = limit(), out = [];
    var feed = safeCall(function () { return myspoti.spotify.home.feed('ALL', n); }, null);
    var shelves = feed && Array.isArray(feed.shelves) ? feed.shelves : [];

    if (feed && feed.greeting) {
      out.push({ type: 'text', style: 'title', text: String(feed.greeting).slice(0, 80) });
    }

    // Compact quick-pick cards near the top, like the first personalised grid in YT Music.
    var quick = [];
    shelves.slice(0, 2).forEach(function (s) {
      arr(s.items).forEach(function (x) {
        var item = itemOf(x);
        if (item && quick.length < 6 && !quick.some(function (q) { return q.open === item.uri; })) {
          quick.push({ type: 'card', title: item.title, subtitle: item.subtitle, image: item.image, open: item.uri });
        }
      });
    });
    if (quick.length) {
      out.push({ type: 'section', title: 'Quick picks', subtitle: 'Jump back into your music', blocks: quick });
    }

    // Preserve Spotify's own personalised shelves, but render them as clean native rows.
    shelves.slice(0, 5).forEach(function (s) {
      var title = titleOf(s);
      addShelf(out, title, s.subtitle || s.description || 'Picked for you', s.items || s.contents || []);
    });

    if (myspoti.settings.get('showLiked') !== false) {
      var liked = safeCall(function () { return myspoti.spotify.library.likedTracks(0, n); }, null);
      var likedItems = blockItems(liked, 'track');
      if (likedItems.length) out.push({
        type: 'section', title: 'Your favourites', subtitle: 'Songs you have saved',
        blocks: [{ type: 'tracks', title: 'Liked songs', items: likedItems }]
      });
    }
    if (myspoti.settings.get('showPlaylists') !== false) {
      var mine = safeCall(function () { return myspoti.spotify.playlists.mine(); }, null);
      var own = blockItems(mine, 'playlist');
      if (own.length) out.push({
        type: 'section', title: 'Your playlists', subtitle: 'Made and collected by you',
        blocks: [{ type: 'playlists', title: 'Your playlists', items: own }]
      });
    }

    if (!out.length) out.push({
      type: 'text', style: 'caption',
      text: 'Your discovery mix is waiting. Sign in to Spotify and refresh Home to load personalised shelves.'
    });
    return out.slice(0, 10);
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
