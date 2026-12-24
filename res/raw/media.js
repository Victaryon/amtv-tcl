// Tells the Android side what plays (MediaSession: a launcher's Now Playing widget, the remote's media
// keys): the track's title, artist, album, cover address and length, MusicKit's playbackState and the
// position. Sent when the track or the state changes, and after a seek. Idempotent.
(function () {
  if (window.__amtvMedia) return;
  window.__amtvMedia = true;
  var lastTime = 0;
  function send() {
    var mk = window.MusicKit && MusicKit.getInstance && MusicKit.getInstance();
    if (!mk || !window.AmtvNative || !AmtvNative.media) return;
    var n = mk.nowPlayingItem, a = (n && n.attributes) || {};
    var art = (a.artwork && a.artwork.url) || (n && n.artworkURL) || '';
    art = String(art).replace('{w}', '512').replace('{h}', '512').replace('{f}', 'jpg');
    var dur = (n && n.playbackDuration) || a.durationInMillis || 0;
    var pos = Math.round((mk.currentPlaybackTime || 0) * 1000);
    try {
      AmtvNative.media(String(a.name || (n && n.title) || ''), String(a.artistName || (n && n.artistName) || ''),
        String(a.albumName || (n && n.albumName) || ''), art, Math.round(dur), pos, mk.playbackState | 0);
    } catch (e) {}
  }
  (function hook(tries) {
    var mk = window.MusicKit && MusicKit.getInstance && MusicKit.getInstance();
    if (!mk) { if (tries > 0) setTimeout(function () { hook(tries - 1); }, 1000); return; }
    mk.addEventListener('nowPlayingItemDidChange', send);
    mk.addEventListener('playbackStateDidChange', send);
    // A jump in position (a seek) re-anchors the system's clock; ordinary progress it extrapolates itself.
    mk.addEventListener('playbackTimeDidChange', function () {
      var t = mk.currentPlaybackTime || 0;
      if (Math.abs(t - lastTime) > 3) send();
      lastTime = t;
    });
    send();
  })(90);
})();
