// Map iteration follows insertion order. Reinsert a hit to make it the most recent entry.
export function cached<T extends object>(limit: number, create: (key: string) => T) {
  const values = new Map<string, T>();
  return (key: string) => {
    const value = values.get(key) ?? create(key);
    values.delete(key);
    if (values.size >= limit) {
      const oldest = values.keys().next();
      if (!oldest.done) values.delete(oldest.value);
    }
    values.set(key, value);
    return value;
  };
}
