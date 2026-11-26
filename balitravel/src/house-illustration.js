export function mountHouseIllustration(container) {
  const existing = container.querySelector('img');
  if (existing) return existing;

  const doc = container.ownerDocument;
  const image = doc.createElement('img');
  image.setAttribute('class', 'house-illustration__art');
  image.setAttribute('alt', 'Architectural reconstruction of the House of the Prince of Bạc Liêu');
  image.setAttribute('width', '1200');
  image.setAttribute('height', '760');
  image.setAttribute('decoding', 'async');
  image.setAttribute('loading', 'lazy');
  image.setAttribute('fetchpriority', 'low');
  image.setAttribute('sizes', '(max-width: 430px) 100vw, 430px');
  image.setAttribute('srcset', 'assets/house-prince-2.5d-480.webp 480w, assets/house-prince-2.5d.webp 1000w');
  image.setAttribute('src', 'assets/house-prince-2.5d.webp');
  container.appendChild(image);
  return image;
}
