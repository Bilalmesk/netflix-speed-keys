'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createVideoHostModule } = require('../src/host/video.js');
const { createSitesModule } = require('../src/core/sites.js');

const videos = createVideoHostModule();
const sites = createSitesModule();

function fakeVideo(rect = { width: 800, height: 450 }) {
  return {
    paused: false,
    ended: false,
    readyState: 4,
    getBoundingClientRect: () => rect,
  };
}

function fakeDocument({ pathname = '/watch/1', visibleVideos = [], player = null } = {}) {
  return {
    location: { pathname },
    querySelectorAll(selector) {
      return selector === 'video' ? visibleVideos : [];
    },
    querySelector(selector) {
      return selector === '#dv-web-player' ? player : null;
    },
    defaultView: null,
  };
}

test('findVideo ignores watch paths on browse pages', () => {
  const doc = fakeDocument({ pathname: '/browse', visibleVideos: [fakeVideo()] });
  assert.equal(videos.findVideo(sites.SITES.netflix, doc), null);
});

test('findVideo picks the largest visible video on a watch page', () => {
  const small = fakeVideo({ width: 320, height: 180 });
  const large = fakeVideo({ width: 1280, height: 720 });
  const doc = fakeDocument({ pathname: '/watch/1', visibleVideos: [small, large] });

  assert.equal(videos.findVideo(sites.SITES.netflix, doc), large);
});

test('YouTube home is not a watch page but /watch is', () => {
  const video = fakeVideo();
  assert.equal(
    videos.findVideo(sites.SITES.youtube, fakeDocument({ pathname: '/', visibleVideos: [video] })),
    null,
  );
  assert.equal(
    videos.findVideo(sites.SITES.youtube, fakeDocument({ pathname: '/watch', visibleVideos: [video] })),
    video,
  );
});

test('Prime Video resolves the player root and ignores a closed player', () => {
  const video = fakeVideo();
  const player = {
    querySelector: (selector) => (selector === 'video' ? video : null),
  };

  assert.equal(
    videos.findVideo(
      sites.SITES.primevideo,
      fakeDocument({ pathname: '/detail/abc', player }),
    ),
    video,
  );
  assert.equal(
    videos.findVideo(sites.SITES.primevideo, fakeDocument({ pathname: '/detail/abc', player: null })),
    null,
  );
});
