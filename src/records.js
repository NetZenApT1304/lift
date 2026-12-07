// The station's records, as the records engine holds them, and how searching works.
// Night one's code: the account number of the foreman of Works crew 7.
//   The latest shift log names the foreman (E. Hask; an older log names an acting foreman).
//   His indenture file gives his account number (another Hask, in the Terraces, is a trap).

export const NIGHT1_CODE = '40917';

export const RECORDS = [
  {
    id: 'ORD-1797', kind: 'LEDGER ORDER', title: 'Relay authorisation, day 1,797', day: 1797,
    keys: 'order authorisation code relay tonight foreman crew 7',
    body: 'LEDGER VII TO THE OPERATOR, RELAY HOUSE 9.\n\nTONIGHT’S ORDERS FOR THE WORKS ARE HELD PENDING AUTHORISATION.\n\nAUTHORISATION CODE: THE ACCOUNT NUMBER OF THE FOREMAN OF WORKS CREW 7.\n\nDIAL THE CODE AT THE RELAY TERMINAL IN THE HEADFRAME ROOM BEFORE DAWN.\n\nTHE LEDGER THANKS YOU FOR YOUR CONTINUED SERVICE.',
  },
  {
    id: 'LOG-W7-1796', kind: 'SHIFT LOG', title: 'Works crew 7, day 1,796', day: 1796,
    keys: 'shift log works crew 7 foreman hask kessler marrow dunn',
    body: 'WORKS CREW 7 · NIGHT SHIFT · DAY 1,796\n\nFOREMAN: E. HASK\nON SHIFT: 14\n\nKESSLER J. · MARROW T. · DUNN R. · DUNN S. · PRYCE A. · OKAFOR B. · VALE M. · and 7 others\n\nSALVAGE: 3.1 TONS. QUOTA MET.\n\nNOTES: E. Hask back from the infirmary and resumes as foreman. R. Dunn returns to the line.',
  },
  {
    id: 'LOG-W7-1793', kind: 'SHIFT LOG', title: 'Works crew 7, day 1,793', day: 1793,
    keys: 'shift log works crew 7 acting foreman dunn hask infirmary',
    body: 'WORKS CREW 7 · NIGHT SHIFT · DAY 1,793\n\nACTING FOREMAN: R. DUNN\n(E. HASK IN THE INFIRMARY: BURNS TO BOTH HANDS, FOUNDRY)\nON SHIFT: 13\n\nSALVAGE: 2.4 TONS. QUOTA SHORT. SHORTFALL ADDED TO CREW ACCOUNTS.',
  },
  {
    id: 'IND-40917', kind: 'INDENTURE FILE', title: 'Hask, Edwin', day: 1702,
    keys: 'indenture file hask edwin 40917 foreman works crew 7 account',
    body: 'INDENTURE FILE\n\nNAME: HASK, EDWIN\nACCOUNT: 40917\nINDENTURED: DAY 1,611\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7\nRANK: FOREMAN, FROM DAY 1,702\n\nBALANCE OWED ON TRANSFER: 4,210\nMARKS: LEFT FOREARM, CLEAR.\n\nREMARKS: Reliable. Keeps his crew working. Asks too many questions about rates.',
  },
  {
    id: 'IND-40971', kind: 'INDENTURE FILE', title: 'Hask, Edith', day: 1688,
    keys: 'indenture file hask edith 40971 laundress terraces account',
    body: 'INDENTURE FILE\n\nNAME: HASK, EDITH\nACCOUNT: 40971\nINDENTURED: DAY 1,688\nASSIGNED: TERRACES LAUNDRY, ROW 12\n\nBALANCE OWED: 960\nMARKS: LEFT FOREARM, CLEAR.\n\nREMARKS: No relation to Works staff on file.',
  },
  {
    id: 'IND-52206', kind: 'INDENTURE FILE', title: 'Dunn, Robert', day: 1650,
    keys: 'indenture file dunn robert 52206 works crew 7 account twin',
    body: 'INDENTURE FILE\n\nNAME: DUNN, ROBERT\nACCOUNT: 52206\nINDENTURED: DAY 1,650 (WITH HIS BROTHER)\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7\nRANK: LABOURER. ACTING FOREMAN DAYS 1,790–1,795.\n\nBALANCE OWED: 3,385',
  },
  {
    id: 'IND-52207', kind: 'INDENTURE FILE', title: 'Dunn, Samuel', day: 1650,
    keys: 'indenture file dunn samuel 52207 works crew 7 account twin',
    body: 'INDENTURE FILE\n\nNAME: DUNN, SAMUEL\nACCOUNT: 52207\nINDENTURED: DAY 1,650 (WITH HIS BROTHER)\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7\nRANK: LABOURER\n\nBALANCE OWED: 3,390',
  },
  {
    id: 'IND-31448', kind: 'INDENTURE FILE', title: 'Kessler, Jonas', day: 1597,
    keys: 'indenture file kessler jonas 31448 works crew 7 account',
    body: 'INDENTURE FILE\n\nNAME: KESSLER, JONAS\nACCOUNT: 31448\nINDENTURED: DAY 1,597\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7\nRANK: LABOURER\n\nBALANCE OWED: 5,020\n\nREMARKS: Argumentative. Watch him.',
  },
  {
    id: 'IND-27730', kind: 'INDENTURE FILE', title: 'Marrow, Tomas', day: 1663,
    keys: 'indenture file marrow tomas 27730 works crew 7 account ilse reach',
    body: 'INDENTURE FILE\n\nNAME: MARROW, TOMAS\nACCOUNT: 27730\nINDENTURED: DAY 1,663\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7\nRANK: LABOURER\nNEXT OF KIN: ILSE MARROW (SISTER), DOCKHAND, THE REACH\n\nBALANCE OWED: 2,740',
  },
  {
    id: 'STM-40917', kind: 'STATEMENT OF ACCOUNT', title: 'Account 40917, day 1,790', day: 1790,
    keys: 'statement account 40917 hask balance',
    body: 'STATEMENT OF ACCOUNT · DAY 1,790\n\nACCOUNT: 40917 (E. HASK)\n\nBALANCE BROUGHT FORWARD: 3,912\nSALVAGE CREDITED: 118\nBOARD AND LODGING: 64\nCREW SHORTFALL SHARE: 30\nRATE ADJUSTMENT: 84\n\nBALANCE OWED: 3,972\n\nRATES ARE SUBJECT TO CHANGE.',
  },
  {
    id: 'TEL-1791', kind: 'TELEGRAM', title: 'Exchange to Lift Head, day 1,791', day: 1791,
    keys: 'telegram exchange lift head foreclosure lock authorisation records',
    body: 'EXCHANGE TO LIFT HEAD R9 · DAY 1,791\n\nFORECLOSURE LOCK APPLIED TO ALL CITY STATIONS. STATION POWER SUSPENDED.\n\nRELAYS TO THE WORKS NOW REQUIRE OPERATOR AUTHORISATION. LEDGER VII WILL SET A NEW RULE EACH NIGHT. THE OPERATOR WILL FIND THE CODE IN THE STATION RECORDS.\n\nENDS.',
  },
  {
    id: 'BLF-1795', kind: 'BAILIFF REPORT', title: 'Stacks ration hall, day 1,795', day: 1795,
    keys: 'bailiff report stacks ration hall burned marks skin',
    body: 'BAILIFF REPORT · STACKS RATION HALL · DAY 1,795\n\nCROWD OF APPROX. 300 FIRE SURVIVORS AT THE GATE. NONE CARRIED READABLE MARKS. ALL REFUSED. CROWD DISPERSED.\n\nNOTE: THREE CITIZENS FOUND IN THE STACKS WITH THE SKIN OF THE LEFT FOREARM REMOVED. MARKS TAKEN. SURVIVORS ARE BELIEVED TO BE WEARING THEM AT OTHER GATES.\n\nCITIZENS WITH CLEAR MARKS ARE ADVISED TO STAY INDOORS AFTER DARK.',
  },
  {
    id: 'NTC-1794', kind: 'CONSTABULARY NOTICE', title: 'After dark, day 1,794', day: 1794,
    keys: 'notice constabulary burned lamps light dark doors',
    body: 'NOTICE TO ALL HOUSEHOLDS · DAY 1,794\n\nBAR YOUR DOORS AFTER DARK.\n\nTHE BURNED DO NOT GO NEAR A LIT LAMP. KEEP A LIGHT AT EVERY DOOR YOU CANNOT WATCH.\n\nDO NOT ANSWER THEM. THEY KNOW NAMES.',
  },
  {
    id: 'RAT-1797', kind: 'RATION ORDER', title: 'Works crew 7, day 1,797', day: 1797,
    keys: 'ration order works crew 7',
    body: 'RATION ORDER · WORKS CREW 7 · DAY 1,797\n\nRATIONS STAND.\nWATER STANDS.\n\nPENDING RELAY AUTHORISATION.',
  },
  {
    id: 'NOTE-ORRIN', kind: 'OPERATOR’S NOTE', title: 'For whoever has this desk next', day: 1640,
    keys: 'note operator orrin help search how',
    body: 'Search by a name, an account number or a day. Use the arrow keys to pick a record and OPEN to read it.\n\nThe Ledger sees every search you make.\n\nAnd the keys are loud. Whatever is outside can hear you typing.\n\n— H. Orrin',
  },
];

// Every word of the query must appear somewhere in the record.
export function search(query) {
  const words = query.toLowerCase().replace(/[,]/g, '').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return RECORDS.filter((r) => {
    const hay = `${r.id} ${r.kind} ${r.title} ${r.day} ${r.keys} ${r.body}`.toLowerCase().replace(/,/g, '');
    return words.every((w) => hay.includes(w));
  });
}
