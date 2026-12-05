// Screen headings with conservative glyph widths. PowerPoint measures actual text later.
export function estimatedPoints(text, fontSize) {
  let em = 0;
  for (const glyph of text.normalize("NFC")) {
    if (/\p{Mark}/u.test(glyph)) continue;
    if (/\s/u.test(glyph)) em += .33;
    else if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(glyph)
      || glyph.codePointAt(0) >= 0x2e80) em += 1;
    else if (/[MW@%]/.test(glyph)) em += .9;
    else if (/[A-Z0-9]/.test(glyph)) em += .67;
    else em += .56;
  }
  return em*fontSize;
}

export function summaryMode(items, columnWidth, fontSize) {
  const capacity=columnWidth*72*.95;
  return items.some(([heading])=>heading.includes("\n") || estimatedPoints(heading,fontSize)>capacity)
    ? "rows" : "columns";
}
