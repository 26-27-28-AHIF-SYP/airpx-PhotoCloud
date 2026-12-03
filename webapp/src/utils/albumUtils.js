export const NO_ALBUM_TARGET = "__no_album__";

export function collectAlbumIds(album) {
  return [
    album.id,
    ...album.children.flatMap((child) => collectAlbumIds(child)),
  ];
}

export function getAlbumIds(albumId, albums) {
  for (const candidate of albums) {
    if (candidate.id === albumId) {
      return collectAlbumIds(candidate);
    }

    const childIds = getAlbumIds(albumId, candidate.children);
    if (childIds.length) return childIds;
  }
  return [];
}

export function getAlbumName(albumId, albums) {
  for (const album of albums) {
    if (album.id === albumId) return album.name;
    const childName = getAlbumName(albumId, album.children);
    if (childName) return childName;
  }
  return "";
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toLocaleString("de-AT", { maximumFractionDigits: 1 })} ${units[unitIndex]}`;
}
