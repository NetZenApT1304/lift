// The station's records, as the records engine holds them, and how searching works.
//
// Night one holds four orders. Each one is released by its own code, and each code is
// found by reading two records: one to learn who or what the order means, one to get the
// number. Each has a trap that looks right.
//   1. Foreman of Works crew 7. The latest shift log names E. Hask (an older log names
//      an acting foreman); his indenture file gives 40917 (Edith Hask, 40971, is a trap).
//   2. Next of kin of T. Marrow. His file names his sister Ilse, a dockhand in the Reach;
//      her file gives 63184 (Ilsa Marrow, a seamstress, 63148, is a trap).
//   3. The pump fitted at the Works on day 1,795. The maintenance report gives 70358
//      (the pump it replaced, 70385, is in an older report and in the same one).
//   4. Whoever replaced J. Kessler on crew 7. The transfer notice names O. Vance from
//      crew 4; his file gives 18265 (Owen Vance, crew 4, 18256, is a trap).

export const NIGHT1_ORDERS = [
  { code: '40917', name: 'RATIONS', lines: ['ORDER 1 OF 4 · RATIONS, CREW 7.', 'CODE: THE ACCOUNT NUMBER OF THE', 'FOREMAN OF WORKS CREW 7.'] },
  { code: '63184', name: 'BURIAL', lines: ['ORDER 2 OF 4 · BURIAL RELEASE.', 'CODE: THE ACCOUNT NUMBER OF THE', 'NEXT OF KIN OF T. MARROW, CREW 7.'] },
  { code: '70358', name: 'WATER', lines: ['ORDER 3 OF 4 · WATER, THE WORKS.', 'CODE: THE SERIAL NUMBER OF THE PUMP', 'FITTED AT THE WORKS ON DAY 1,795.'] },
  { code: '18265', name: 'SHIFT', lines: ['ORDER 4 OF 4 · SHIFT ROSTER.', 'CODE: THE ACCOUNT NUMBER OF THE MAN', 'WHO REPLACED J. KESSLER ON CREW 7.'] },
];
export const NIGHT1_CODE = NIGHT1_ORDERS[0].code;

export const RECORDS = [
  {
    id: 'ORD-1797', kind: 'LEDGER ORDER', title: 'Relay authorisation, day 1,797', day: 1797,
    keys: 'order orders authorisation code relay tonight foreman crew 7 marrow kin pump kessler four',
    body: 'LEDGER VII TO THE OPERATOR, RELAY HOUSE 9.\n\nFOUR ORDERS FOR THE WORKS ARE HELD PENDING AUTHORISATION. KEY EACH CODE AT THE RELAY MONITOR, IN ORDER, BEFORE DAWN.\n\n1. RATIONS, CREW 7: THE ACCOUNT NUMBER OF THE FOREMAN OF WORKS CREW 7.\n\n2. BURIAL RELEASE: THE ACCOUNT NUMBER OF THE NEXT OF KIN OF T. MARROW, CREW 7.\n\n3. WATER, THE WORKS: THE SERIAL NUMBER OF THE PUMP FITTED AT THE WORKS ON DAY 1,795.\n\n4. SHIFT ROSTER: THE ACCOUNT NUMBER OF THE MAN WHO REPLACED J. KESSLER ON CREW 7.\n\nTHE LEDGER THANKS YOU FOR YOUR CONTINUED SERVICE.',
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
    keys: 'indenture file kessler jonas 31448 works crew 7 account transferred',
    body: 'INDENTURE FILE\n\nNAME: KESSLER, JONAS\nACCOUNT: 31448\nINDENTURED: DAY 1,597\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7 (TRANSFERRED DAY 1,796: SEE TRANSFER NOTICE)\nRANK: LABOURER\n\nBALANCE OWED: 5,020\n\nREMARKS: Argumentative. Watch him.',
  },
  {
    id: 'IND-27730', kind: 'INDENTURE FILE', title: 'Marrow, Tomas', day: 1663,
    keys: 'indenture file marrow tomas 27730 works crew 7 account ilse reach kin deceased',
    body: 'INDENTURE FILE\n\nNAME: MARROW, TOMAS\nACCOUNT: 27730\nINDENTURED: DAY 1,663\nASSIGNED: TITHE RECLAMATION WORKS, CREW 7\nRANK: LABOURER\nNEXT OF KIN: ILSE MARROW (SISTER), DOCKHAND, THE REACH\n\nSTATUS: DECEASED, DAY 1,796. CRUSHED, NUMBER 2 SHAFT.\nBALANCE OWED: 2,740. TRANSFERS TO NEXT OF KIN.',
  },
  {
    id: 'IND-63184', kind: 'INDENTURE FILE', title: 'Marrow, Ilse', day: 1671,
    keys: 'indenture file marrow ilse 63184 dockhand reach sister kin account',
    body: 'INDENTURE FILE\n\nNAME: MARROW, ILSE\nACCOUNT: 63184\nINDENTURED: DAY 1,671\nASSIGNED: THE REACH, NUMBER 3 DOCK\nRANK: DOCKHAND\nNEXT OF KIN: TOMAS MARROW (BROTHER), WORKS CREW 7\n\nBALANCE OWED: 1,905',
  },
  {
    id: 'IND-63148', kind: 'INDENTURE FILE', title: 'Marrow, Ilsa', day: 1702,
    keys: 'indenture file marrow ilsa 63148 seamstress stacks account',
    body: 'INDENTURE FILE\n\nNAME: MARROW, ILSA\nACCOUNT: 63148\nINDENTURED: DAY 1,702\nASSIGNED: THE STACKS, SEWING ROOM 4\nRANK: SEAMSTRESS\nNEXT OF KIN: NONE ON FILE\n\nBALANCE OWED: 2,210',
  },
  {
    id: 'MNT-1795', kind: 'MAINTENANCE REPORT', title: 'The Works, number 2 shaft, day 1,795', day: 1795,
    keys: 'maintenance report works pump serial shaft water fitted replaced',
    body: 'MAINTENANCE REPORT · THE WORKS · DAY 1,795\n\nNUMBER 2 SHAFT, SUMP PUMP.\n\nREMOVED: PUMP SERIAL 70385 (SEIZED, FLOOD DAMAGE).\nFITTED: PUMP SERIAL 70358, FROM STORES.\n\nWATER TO THE WORKS RESTORED 04:10.\n\nNOTE: THE SHAFT FLOODED TO THE SECOND LEVEL. ONE MAN WAS NOT ACCOUNTED FOR UNTIL THE WATER WAS DOWN.',
  },
  {
    id: 'MNT-1771', kind: 'MAINTENANCE REPORT', title: 'The Works, number 2 shaft, day 1,771', day: 1771,
    keys: 'maintenance report works pump serial shaft water fitted',
    body: 'MAINTENANCE REPORT · THE WORKS · DAY 1,771\n\nNUMBER 2 SHAFT, SUMP PUMP.\n\nFITTED: PUMP SERIAL 70385, NEW.\n\nOLD PUMP SENT FOR SCRAP. CHARGED TO CREW ACCOUNTS.',
  },
  {
    id: 'TRF-1796', kind: 'TRANSFER NOTICE', title: 'Works crews 4 and 7, day 1,796', day: 1796,
    keys: 'transfer notice kessler vance crew 4 crew 7 replaced replacement roster',
    body: 'TRANSFER NOTICE · DAY 1,796\n\nJ. KESSLER (CREW 7) TO THE STACKS RECLAMATION GANG, FOR INSUBORDINATION.\n\nREPLACED ON CREW 7 BY O. VANCE, FROM CREW 4.\n\nCREW 4 TO RECRUIT FROM THE INFIRMARY ROLL.',
  },
  {
    id: 'IND-18265', kind: 'INDENTURE FILE', title: 'Vance, Oren', day: 1580,
    keys: 'indenture file vance oren 18265 works crew 4 crew 7 account',
    body: 'INDENTURE FILE\n\nNAME: VANCE, OREN\nACCOUNT: 18265\nINDENTURED: DAY 1,580\nASSIGNED: TITHE RECLAMATION WORKS, CREW 4. CREW 7 FROM DAY 1,796.\nRANK: LABOURER\n\nBALANCE OWED: 6,118\n\nREMARKS: Quiet. Does what he is told.',
  },
  {
    id: 'IND-18256', kind: 'INDENTURE FILE', title: 'Vance, Owen', day: 1612,
    keys: 'indenture file vance owen 18256 works crew 4 account',
    body: 'INDENTURE FILE\n\nNAME: VANCE, OWEN\nACCOUNT: 18256\nINDENTURED: DAY 1,612\nASSIGNED: TITHE RECLAMATION WORKS, CREW 4\nRANK: LABOURER\n\nBALANCE OWED: 4,477\n\nREMARKS: Cousin to O. Vance. Do not put them on the same shift.',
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
    body: 'RATION ORDER · WORKS CREW 7 · DAY 1,797\n\nRATIONS STAND.\nWATER STANDS.\nBURIAL: T. MARROW, PENDING RELEASE TO NEXT OF KIN.\n\nPENDING RELAY AUTHORISATION.',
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
