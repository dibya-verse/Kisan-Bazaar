export function navigateTo(hash) {
  if (hash.startsWith('#')) hash = hash.slice(1);
  location.hash = hash || '/';
}

export function getRoute() {
  const raw = (location.hash || '#/').slice(1);
  const [path, search] = raw.split('?');
  const params = new URLSearchParams(search || '');
  return { path: path || '/', params };
}
