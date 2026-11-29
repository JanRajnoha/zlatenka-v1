/*
 * OBSAZENOST CHATY – tento soubor upravujte pro změnu kalendáře na webu.
 *
 * Každý řádek = jeden rezervovaný pobyt:
 *   od    – den příjezdu (RRRR-MM-DD)
 *   do    – den odjezdu  (RRRR-MM-DD)
 *   vchod – "A" nebo "B" pro jednu polovinu chaty; vynechte, pokud je obsazená celá chata
 *
 * Příklad:
 *   { od: "2027-07-03", do: "2027-07-10" },              // celá chata
 *   { od: "2027-08-14", do: "2027-08-21", vchod: "A" },  // jen vchod A
 *
 * Dny příjezdu a odjezdu se v kalendáři zobrazí jako „přechodné“ (napůl).
 */
window.OBSAZENOST = [
  { od: "2026-12-30", do: "2027-01-03" },
  { od: "2027-01-14", do: "2027-01-17" },
  { od: "2027-01-27", do: "2027-01-31" },
  { od: "2027-02-07", do: "2027-02-13" },
];
