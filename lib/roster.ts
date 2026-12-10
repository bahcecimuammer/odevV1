export const rosterLimit = 200;
export function parseRoster(input: string, existing: Set<string> = new Set()) {
  const seen = new Set<string>();
  const rows = [];
  for (const [index, line] of input.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).entries()) {
    if (!line.trim()) continue;
    const cells = line.split(line.includes("\t") ? "\t" : ";").map(cell => cell.trim());
    const [name = "", s = "", p = ""] = cells;
    if (!rows.length && /^(ad soyad|adı soyadı|öğrenci adı soyadı)$/iu.test(name.toLocaleLowerCase("tr")) && s.toLocaleLowerCase("tr").includes("öğrenci") && p.toLocaleLowerCase("tr").includes("veli")) continue;
    const student = s.toLowerCase(), parent = p.toLowerCase();
    let error = "";
    if (cells.length !== 3) error = "Üç sütun gerekli.";
    else if (!name || name.length > 100) error = "Ad soyad 1–100 karakter olmalı.";
    else if (![student, parent].every(e => /^[^\s@;]+@[^\s@;]+\.[^\s@;]+$/.test(e) && e.length <= 254)) error = "E-posta adreslerini kontrol edin.";
    else if (student === parent) error = "Öğrenci ve veli adresleri farklı olmalı.";
    else if (seen.has(student)) error = "Öğrenci listede tekrarlanıyor.";
    seen.add(student);
    rows.push({line:index+1, name, student, parent, error, exists:existing.has(student)});
  }
  return rows;
}
