import { MAX_CENTS } from './backup.ts';

type Size = { width: number; height: number };
export type Box = Size & { x: number; y: number };
/** A word that the phone read, with its place on the photo and how far it is turned, in degrees clockwise. */
export type Word = Box & { text: string; angle: number };
export type ReadAmount = Box & { cents: number };

const MOST = 3;
const BEST = /\b(grand total|(total )?amount due|total due)\b/;
const TOTAL = /\btotal\b/;
const NOT_THE_TOTAL = /\b(sub ?total|cash|change|vat|discounts?|tendered|savings|items?|qty|points)\b/;
// "₱1,000.00", "PHP75.00", and "120.00V" for an item with VAT. The phone can read "₱" as another letter.
const AMOUNT = /^(?:php|[^\d\s.,−-])?(\d{1,3}(?:,\d{3})+|\d{1,8})(?:\.(\d\d))?[a-z*]{0,2}$/;

type Found = ReadAmount & { whole: boolean };
type Line = { text: string; found: Found[] };

/** The amounts on a receipt: first the most likely total, then the largest others. At most three. */
export function amountsOn(words: readonly Word[]): ReadAmount[] {
  const lines = linesOf(words).map(readLine);
  const exact = lines.flatMap(({ found }) => found.filter(({ whole }) => !whole)).sort((a, b) => b.cents - a.cents);
  const total = findTotal(lines) ?? exact[0];
  if (!total) return [];
  const amounts = new Map([total, ...exact].map((one) => [one.cents, one]));
  amounts.set(total.cents, total); // the same amount can stand on more lines
  return [...amounts.values()].slice(0, MOST).map(({ whole: _, ...amount }) => amount);
}

function findTotal(lines: Line[]): Found | undefined {
  const best = lines.map((line, i) => ({ line, i })).filter(({ line }) => BEST.test(line.text));
  const plain = lines
    .map((line, i) => ({ line, i }))
    .filter(({ line }) => TOTAL.test(line.text) && !NOT_THE_TOTAL.test(line.text));
  for (const group of [best, plain]) {
    // From the bottom up: a later total has the discounts in it.
    const found = group.reverse().map(({ line, i }) => {
      const next = lines[i + 1];
      return line.found.length || !next || NOT_THE_TOTAL.test(next.text) ? line.found : next.found;
    });
    const all = found.map((amounts) => amounts.findLast(({ whole }) => !whole) ?? amounts.at(-1)).filter((one) => !!one);
    const one = all.find(({ whole }) => !whole) ?? all[0];
    if (one) return one;
  }
}

/** Words at about the same height are one printed line, once the receipt is turned upright. */
function linesOf(words: readonly Word[]): Word[][] {
  const lines: Word[][] = [];
  const angles = words.map(({ angle }) => angle).sort((a, b) => a - b);
  const slope = Math.tan(((angles[angles.length >> 1] ?? 0) * Math.PI) / 180);
  const middle = ({ x, y, width, height }: Box) => y + height / 2 - (x + width / 2) * slope;
  for (const word of [...words].sort((a, b) => a.x - b.x)) {
    // Compared with the word to its left, so a bend in the paper does not matter.
    const line = lines
      .filter((one) => Math.abs(middle(one.at(-1)!) - middle(word)) < Math.min(one.at(-1)!.height, word.height) / 2)
      .sort((a, b) => Math.abs(middle(a.at(-1)!) - middle(word)) - Math.abs(middle(b.at(-1)!) - middle(word)))[0];
    if (line) line.push(word);
    else lines.push([word]);
  }
  return lines.sort((a, b) => middle(a[0]) - middle(b[0]));
}

function readLine(words: Word[]): Line {
  const text = words
    .map((word) => word.text.toLowerCase())
    .join(' ')
    .replace(/[-:()]+/g, ' ')
    .replace(/\s+/g, ' ');
  const found = words.flatMap(({ text, x, y, width, height }) => {
    const [, pesos, centavos] = AMOUNT.exec(text.toLowerCase().replace(/^[:=(]+|[:=).,]+$/g, '')) ?? [];
    if (!pesos) return [];
    const cents = Number(pesos.replaceAll(',', '')) * 100 + Number(centavos ?? 0);
    return cents > 0 && cents <= MAX_CENTS ? [{ cents, whole: !centavos, x, y, width, height }] : [];
  });
  return { text, found };
}

/** Where `frame` was on the photo. The photo filled the whole screen, so parts of it were cut off. */
export function frameOnPhoto(photo: Size, screen: Size, frame: Box): Box {
  const scale = Math.max(screen.width / photo.width, screen.height / photo.height);
  return {
    x: (frame.x - (screen.width - photo.width * scale) / 2) / scale,
    y: (frame.y - (screen.height - photo.height * scale) / 2) / scale,
    width: frame.width / scale,
    height: frame.height / scale,
  };
}

/** The words with their middle inside `box`. */
export function wordsIn(box: Box, words: readonly Word[]): Word[] {
  return words.filter((word) => {
    const x = word.x + word.width / 2 - box.x;
    const y = word.y + word.height / 2 - box.y;
    return x >= 0 && x <= box.width && y >= 0 && y <= box.height;
  });
}
