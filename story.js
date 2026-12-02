/* The Last Ferry: an original interactive mystery used as the demo story for Branchline.
   Story data is plain JSON shaped so a writer can edit it without touching engine code. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.STORY = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    title: 'The Last Ferry',
    genre: 'Mystery',
    start: 'start',
    timeLimit: 7,
    timeoutNode: 'end_fog',
    minutesPerTick: 5,
    startMinutes: 35,
    clues: {
      logbook: 'Torn logbook page',
      crates: "Reyes's testimony",
      knocking: 'Knocking in the hold',
      teo_clear: "Teo's alibi",
      key: 'Master key',
      ledger: 'Two handwriting ledger',
      motive: "Odessa's letters",
      coat: "Captain's coat",
      bet: "Reyes's wager"
    },
    tiers: {
      lifestyle: 'Lifestyle',
      excited_to_earn: 'Excited to Earn',
      excited_to_use: 'Excited to Use',
      desire: 'Desire'
    },
    nodes: {
      start: {
        text: [
          'The ferry Marigold cuts through fog so thick the lamps look smeared. You are the harbor inspector on a routine night crossing, until the first mate tells you Captain Vale has not answered the radio in an hour.',
          'Thirty five minutes to dock. Four people on board who know more than they are saying.'
        ],
        choices: [
          { text: 'Climb to the bridge', to: 'bridge' },
          { text: 'Find the passengers in the lounge', to: 'lounge' },
          { text: 'Go below to the engine room', to: 'engine' },
          { text: "Borrow the captain's spare coat from the hook by the gangway", to: 'coat', cost: 8, tier: 'lifestyle', set: ['coat'], note: 'Cosmetic outfit. Changes how the crew treats you.' }
        ]
      },
      coat: {
        text: ['The coat hangs heavy with brass buttons. In the window glass you look like someone people obey. A deckhand straightens up as you pass.'],
        choices: [{ text: 'Head to the main deck', to: 'hub' }]
      },
      bridge: {
        text: [
          'The bridge is empty. The helm is on autopilot and a coffee sits cold beside the compass. Someone tore a page from the logbook and left the stub.',
          "A small safe is bolted under the chart table. The purser's override code would open it."
        ],
        choices: [
          { text: 'Read what the logbook stub still shows', to: 'bridge_log', time: 1, notReq: ['logbook'] },
          { text: "Open the safe with the purser's override code", to: 'cabin', cost: 12, tier: 'excited_to_use', time: 1, set: ['key'], notReq: ['key'], note: "Unlocks the captain's cabin." },
          { text: 'Go back to the main deck', to: 'hub' }
        ]
      },
      bridge_log: {
        text: ["The stub holds the pressure marks of a handwritten line: Crate 14, not on manifest. Ask Cole. Cole is the purser, Imani Cole."],
        choices: [{ text: 'Go back to the main deck', to: 'hub', set: ['logbook'] }]
      },
      lounge: {
        text: [
          'Passengers cluster under yellow light. Harlan Reyes, a salt merchant with soft hands, studies you over a paper cup. Imani Cole, the purser, hurries over with a tray and a smile that arrives a second too late.'
        ],
        choices: [
          { text: 'Press Reyes for what he saw', to: 'lounge_reyes', time: 1, notReq: ['crates'] },
          { text: 'Chat with Imani', to: 'lounge_imani', time: 1 },
          { text: 'Go back to the main deck', to: 'hub' }
        ]
      },
      lounge_reyes: {
        text: [
          "Reyes lowers his voice. I saw Cole loading crates before we left. Crates the manifest did not list. I thought it was none of my business.",
          'He slides a poker chit across the table. He is offering a wager, and a favor if you win it.'
        ],
        choices: [
          { text: "Stake 10 gems on Reyes's bet that the culprit is not the engineer", to: 'hub', cost: 10, tier: 'excited_to_earn', set: ['crates', 'bet'], note: 'Pays 25 gems if you name the right person.' },
          { text: 'Decline politely and take his statement', to: 'hub', set: ['crates'] }
        ]
      },
      lounge_imani: {
        text: ['Imani laughs too easily. The captain? Probably sulking in her cabin. She does that.', 'She touches her keyring. One key is missing, and the empty hook shows.'],
        choices: [{ text: 'Thank her and go back to the main deck', to: 'hub' }]
      },
      engine: {
        text: [
          'Heat and diesel. Teo Brandt, the engineer, wipes his hands on a rag and flinches when you say the captain\'s name. Under the thrum, something knocks. Slow. Deliberate.'
        ],
        choices: [
          { text: 'Question Teo', to: 'engine_teo', time: 1, notReq: ['teo_clear'] },
          { text: 'Follow the knocking', to: 'engine_knock', time: 1, notReq: ['knocking'] },
          { text: 'Go back to the main deck', to: 'hub' }
        ]
      },
      engine_teo: {
        text: [
          "Teo shows you a pump he has been repairing since ten, a grease handprint on every gauge. I never left this room. Ask anyone who walks past.",
          'A deckhand initialed the engine log twice since ten. He is nervous, not guilty.'
        ],
        choices: [{ text: 'Go back to the main deck', to: 'hub', set: ['teo_clear'], rel: { teo: 1 } }]
      },
      engine_knock: {
        text: ['The knocking comes from behind the cold hold bulkhead. Three taps, a pause, three taps. Someone is alive in there, and the bulkhead door is chained.'],
        choices: [{ text: 'Go back to the main deck', to: 'hub', set: ['knocking'] }]
      },
      hub: {
        text: ['Eleven twenty. The fog presses at the windows. You can feel the shape of the answer, if not the proof.'],
        choices: [
          { text: 'Climb to the bridge', to: 'bridge' },
          { text: 'Check on the lounge', to: 'lounge' },
          { text: 'Go below to the engine room', to: 'engine' },
          { text: "Let yourself into the captain's cabin", to: 'cabin', req: ['key'], time: 1 },
          { text: 'Confront Imani Cole', to: 'confront_imani', req: ['logbook', 'crates'] },
          { text: 'Open the cold hold with the engineer\'s bolt cutters', to: 'cold_hold', req: ['knocking', 'teo_clear'], time: 1 },
          { text: 'Accuse Teo Brandt', to: 'accuse_teo' }
        ]
      },
      cabin: {
        text: [
          "The captain's cabin is tidy but for a ledger left open under a lamp. Entries in two handwriting styles. One matches the purser's.",
          'A bundle of letters sits in the drawer, tied with string.'
        ],
        choices: [
          { text: 'Take the ledger', to: 'hub', set: ['ledger'], notReq: ['ledger'], time: 1 },
          { text: "Read Odessa's private letters", to: 'cabin_letters', cost: 20, tier: 'desire', set: ['motive'], notReq: ['motive'], note: 'Backstory and a motive that breaks the case open.' },
          { text: 'Return to the main deck', to: 'hub' }
        ]
      },
      cabin_letters: {
        text: [
          'Letters to a sister on the mainland. Odessa knew about the crates for weeks and meant to report Imani at the dock. That gives Imani a motive and a deadline.',
          'The last letter is dated this morning. It ends mid sentence.'
        ],
        choices: [{ text: 'Back to the cabin', to: 'cabin' }]
      },
      confront_imani: {
        text: [
          'You lay out the torn page, Reyes\'s testimony, and the missing key. Imani\'s smile finally stays gone. You have nothing on where she is, she says.'
        ],
        choices: [
          { text: "Pull rank in the captain's coat and read the ledger aloud", to: 'end_gambit', req: ['coat', 'ledger'] },
          { text: "Name her motive, and watch her break", to: 'cold_hold', req: ['motive'], time: 1 },
          { text: 'Demand the captain\'s location, you heard the knocking', to: 'cold_hold', req: ['knocking'], time: 1 },
          { text: 'Bluff that the captain has already talked', to: 'end_fog', notReq: ['knocking', 'motive'] },
          { text: 'Back off and keep investigating', to: 'hub' }
        ]
      },
      cold_hold: {
        text: [
          'Cold air and the smell of fish. Captain Odessa Vale, wrapped in a tarp, hoarse and furious, alive.',
          'Cole, she rasps. Cole and the crates.'
        ],
        choices: [
          { text: "Walk in wearing her coat, captain at your side", to: 'end_gambit', req: ['coat'] },
          { text: 'Bring the captain to the lounge and confront Imani together', to: 'end_full' }
        ]
      },
      accuse_teo: {
        text: ['You name Teo. The engine room goes silent. Reyes shakes his head. Imani\'s relief is a half second too obvious.'],
        choices: [
          { text: 'Hold to your accusation', to: 'end_wrong' },
          { text: 'Back down and keep investigating', to: 'hub' }
        ]
      },
      end_full: {
        ending: { title: 'Full Manifest', type: 'good' },
        gainIf: [{ flag: 'bet', gems: 25 }],
        text: [
          'Odessa walks into the lounge on her own feet. Imani does not run, there is nowhere to run to. At the dock the crates are opened, the logbook stub goes into an evidence bag, and the Marigold sails again by Friday.'
        ]
      },
      end_gambit: {
        ending: { title: "The Captain's Gambit", type: 'best' },
        gainIf: [{ flag: 'bet', gems: 25 }],
        text: [
          'With the coat on your shoulders and the ledger in your hand, no one argues. Imani confesses before the dock lights come up out of the fog. Odessa is freed, and by morning the harbor board has offered you a permanent seat.'
        ]
      },
      end_wrong: {
        ending: { title: 'Quiet Harbor', type: 'bad' },
        text: [
          'Teo is led off in handcuffs. Imani steps ashore with the crowd. They find Odessa in the cold hold at dawn, half frozen and furious, and your report is the first thing she asks to read.'
        ]
      },
      end_fog: {
        ending: { title: 'Fog Bank', type: 'neutral' },
        text: [
          'The Marigold noses into the harbor and the passengers pour off. Evidence goes ashore in coat pockets and handbags. The captain is found hours later, and nobody can say who put her there.'
        ]
      }
    }
  };
});
