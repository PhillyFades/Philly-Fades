// One post, then two photos, so photos pair up side by side in the two-column phone grid.
export function pairPhotos<T>(posts: T[], photos: T[]): T[] {
  const items: T[] = [];
  for (let index = 0; index < Math.max(posts.length, Math.ceil(photos.length / 2)); index += 1) {
    if (posts[index]) items.push(posts[index]);
    items.push(...photos.slice(index * 2, index * 2 + 2));
  }
  return items;
}
