import test from 'node:test';
import assert from 'node:assert/strict';
import { mountHouseIllustration } from '../src/house-illustration.js';

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  appendChild(node) { this.children.push(node); node.parentNode = this; return node; }
  querySelector(selector) {
    return this.children.find(node => selector.startsWith('.')
      ? node.getAttribute('class')?.split(' ').includes(selector.slice(1))
      : node.tagName === selector)
      || this.children.map(node => node.querySelector?.(selector)).find(Boolean);
  }
}

function mount() {
  const container = new Node('div');
  container.ownerDocument = { createElement: tag => new Node(tag) };
  return { container, image: mountHouseIllustration(container) };
}

test('mounts one accessible local WebP reconstruction with reserved dimensions', () => {
  const { container, image } = mount();
  assert.equal(image.tagName, 'img');
  assert.equal(image.getAttribute('class'), 'house-illustration__art');
  assert.equal(image.getAttribute('alt'), 'Architectural reconstruction of the House of the Prince of Bạc Liêu');
  assert.equal(image.getAttribute('src'), 'assets/house-prince-2.5d.webp');
  assert.doesNotMatch(image.getAttribute('src'), /https?:|data:|\.blend|\.png/i);
  assert.equal(image.getAttribute('width'), '1200');
  assert.equal(image.getAttribute('height'), '760');
  assert.equal(image.children.length, 0);
  assert.equal(container.children.length, 1);
});

test('reuses the mounted image on repeated calls', () => {
  const { container, image } = mount();
  assert.equal(mountHouseIllustration(container), image);
  assert.equal(container.children.length, 1);
});

test('provides responsive local WebP candidates for the narrow chapter', () => {
  const { image } = mount();
  assert.equal(image.getAttribute('srcset'), 'assets/house-prince-2.5d-480.webp 480w, assets/house-prince-2.5d.webp 1000w');
  assert.equal(image.getAttribute('sizes'), '(max-width: 430px) 100vw, 430px');
});

test('defers image loading and decoding with low fetch priority', () => {
  const { image } = mount();
  assert.equal(image.getAttribute('decoding'), 'async');
  assert.equal(image.getAttribute('loading'), 'lazy');
  assert.equal(image.getAttribute('fetchpriority'), 'low');
});
