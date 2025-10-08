function doubleQuotes(str: string): `"${string}"` {
  return `"${str}"`;
}

export default function prettyPrintStringList(
  items: readonly string[],
  penultimateWord: string = "and",
  wrapItem: (str: string) => string = doubleQuotes,
): string {
  if (items.length === 0) return "";
  if (items.length === 1 && items[0]) {
    return wrapItem(items[0]);
  }
  let output: string = "";
  let i: number = 0;
  for (const item of items) {
    if (i + 1 === items.length) {
      output += `${penultimateWord} `;
    }
    output += wrapItem(item);
    if (i + 1 < items.length) {
      output += ", ";
    }
    i += 1;
  }
  return output;
}
