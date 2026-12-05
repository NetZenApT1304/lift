// Words: the operator's standing orders, the printer tape, the code card.

export const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};
export const FROM_MORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export const NIGHT1 = {
  day: '1,797',
  group: 'QS',
  combination: [2, 9, 7],   // line 2, relay 9, Ledger Seven
};

export const MANUAL = {
  title: 'RELAY HOUSE STANDING ORDERS',
  cover: ['STANDING', 'ORDERS', 'Lift Head · R9'],
  pages: [
    {
      heading: 'Mains failure',
      typed: true,
      body: 'If the mains fail, the relay runs on the emergency cell.\n\n1. Open the cell cabinet. Its lock is set to three figures: our line, our relay, and the Ledger we serve.\n\n2. Seat the cell in the cradle beneath the junction panel.\n\n3. Patch the cell’s two leads to the circuits you need. The cell carries two circuits and no more.\n\n4. Receive on the printer. Send on the key.',
    },
    {
      heading: 'Sending routine traffic',
      typed: true,
      body: 'Routine traffic travels as its two-letter Concordat group, printed at the foot of the tape.\n\nTap each letter from the code card: a short press for a dot, a long press for a dash.\n\nPause between letters. The sounder dial shows what the line heard.\n\nWhen the group is sent, wait. The Works will answer on the printer.',
    },
    {
      heading: 'A note in the margin',
      typed: false,
      body: 'Whoever has this desk next:\n\nNever patch the Ledger’s circuit off the cell. It notices where its power comes from, and it writes everything down.\n\nThe crew below sign off every night. If they don’t, keep listening.',
      sign: '— H. Orrin, operator, day 1,640',
    },
  ],
};

export const TAPE_ORDER = [
  'CONCORDAT TELEGRAPH',
  'EXCHANGE > WORKS',
  'VIA LIFT HEAD R9',
  'LEDGER DAY 1797',
  '----------------',
  'SHIFT ORDERS:',
  ' QUOTA STANDS',
  ' RATIONS STAND',
  '----------------',
  'RELAY GROUP: QS',
  'ENDS',
];
export const TAPE_REPLY = [
  '================',
  'WORKS > LIFT HEAD',
  'RCVD QS',
  'ALL WELL BELOW',
  'GOODNIGHT R9',
  '   - CREW 7',
];
