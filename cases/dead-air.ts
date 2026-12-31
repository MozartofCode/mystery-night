import type { CaseFile } from "@/lib/types";

export const deadAir: CaseFile = {
  id: "dead-air",
  title: "Dead Air",
  genre: "Horror",
  tagline: "A storm, a hilltop radio station, and a whisper that went out live.",
  setting: "WKXR, a hilltop radio station, 1989",
  minutes: 25,
  felt: "#1b2440",
  victim: "Lenny Voss, 51, host of The Night Owl Hour",
  briefing: [
    "WKXR sits alone on Tolland Hill, and tonight the storm has taken the road and every telephone line but one. Inside, The Night Owl Hour is on the air, as it has been every night for nineteen years.",
    "At 12:58, in the middle of a record, a whisper went out across three counties: \"Lenny… come closer.\" Listeners know that voice. They say it belongs to Walt Brenner, the engineer who died in this booth in the storm of 1979.",
    "At one o'clock the record ended and nobody spoke. Lenny Voss was dead at the microphone. Five people are shut in this building until the road reopens. A ghost did not do this. One of them did.",
  ],
  roundIntros: [
    "The record is still turning on the platter. The booth is as it was found. Everyone is in the lobby with coffee nobody is drinking, and the lights keep dipping with the wind.",
    "The rain has eased enough to cross the yard to the transmitter shed. Someone has forced the drawer of Lenny's desk. And the intern has remembered that his tape recorder was running.",
    "Three in the morning. The plough is on its way up the hill. When it arrives, so do the police, and the person who did this knows it.",
  ],
  suspects: [
    {
      id: "june",
      name: "June Okafor",
      role: "The producer",
      bio: "Ran the board for Lenny for eleven years. Calm in a crisis, which is what this is.",
      voice: "Dry, fast, professional. Talks like someone used to counting down to air. Dark humour under stress.",
      knows: [
        "Lenny had promised listeners a 'big reveal' at one o'clock about how Walt Brenner really died in 1979.",
        "Lenny kept his notes for it locked in his office desk and would not let her read them.",
        "She was on listener line two with a caller from 12:50 until just after one.",
        "At midnight, during the news, Dale said he had to check the booth microphone and told her to stay out of the booth while he did.",
      ],
      hides: [],
      testimony: [
        {
          clueId: "t_june_reveal",
          round: 1,
          say: "Lenny had a big reveal planned for one o'clock. How Walt Brenner really died. He kept the notes locked in his desk and wouldn't even let me see them, and I produce the show.",
        },
        {
          clueId: "t_june_mic",
          round: 2,
          say: "Here's what's bothering me. At midnight, during the news, Dale said he had to check the booth mic. He told me to stay out while he worked. Ten minutes, alone in there, with the door shut.",
        },
      ],
      deflect: [
        "I was on line two with a caller. It's in the log. Ask me something I can actually help with.",
        "I ran his board for eleven years. I'd like to know who did this more than you would.",
      ],
    },
    {
      id: "dale",
      name: "Dale Pruitt",
      role: "The chief engineer",
      bio: "Thirty years keeping WKXR on the air. He holds the only keys to the basement and the breaker panel.",
      voice: "Slow, gruff, practical. Answers in as few words as he can. Talks about equipment more easily than people.",
      knows: [
        "He says he was in the basement nursing the generator from a quarter to one until five past.",
        "He says the storm does strange things to old wiring.",
      ],
      hides: [
        "His cover story: he was in the basement with the generator the whole time and never went near the booth after midnight. He sticks to this.",
        "If shown the 1979 maintenance sheet he admits he signed it, but says Walt Brenner was careless and it was an accident.",
      ],
      testimony: [
        {
          clueId: "t_dale_generator",
          round: 1,
          say: "I was down in the basement with the generator, quarter to one till five past. Storm like this, somebody has to nurse it. First I knew was June shouting.",
        },
        {
          clueId: "t_dale_sheet",
          round: 3,
          requires: ["c_sheet"],
          say: "So I signed that sheet. Ten years ago. Walt was careless and the storm did the rest. That's an accident, and it's got nothing to do with tonight.",
        },
      ],
      deflect: [
        "Old building. Old wiring. Storm. I don't know what else you want me to say.",
        "I told you where I was.",
      ],
    },
    {
      id: "mara",
      name: "Mara Voss",
      role: "The station owner",
      bio: "Lenny's younger sister. She inherited the station and has been trying to sell it to a national chain.",
      voice: "Brisk, tired, businesslike. Grief keeps breaking through and she keeps pushing it back down.",
      knows: [
        "She and Lenny fought about the sale all month. The chain would have cancelled his show.",
        "Lenny owned thirty percent, and the sale needed his signature. His death does not help her sell.",
        "She was in the record library with Caleb, pulling records for the next hour, from twenty to one until the silence.",
        "The whisper came off a tape cartridge. She heard the cart machine click on the monitor speaker before and after it.",
      ],
      hides: [],
      testimony: [
        {
          clueId: "t_mara_sale",
          round: 1,
          say: "Yes, we fought about the sale. But Lenny owned thirty percent and I needed his signature. With him dead the whole deal goes to probate. Killing him is the last thing that helps me.",
        },
        {
          clueId: "t_mara_click",
          round: 2,
          say: "That whisper was no ghost. I grew up in this building. I heard the cart machine click on the monitor, once before the voice and once after. Somebody loaded a tape.",
        },
      ],
      deflect: [
        "He was my brother. Whatever we said to each other this month, he was my brother.",
        "I was in the record library. Caleb was with me.",
      ],
    },
    {
      id: "caleb",
      name: "Caleb Finch",
      role: "The intern",
      bio: "Nineteen, three weeks into the job, and a devoted believer in the ghost of Walt Brenner.",
      voice: "Eager, jumpy, talks too fast. Half thrilled and half terrified. Says 'honestly' a lot.",
      knows: [
        "He was in the record library with Ms Voss from twenty to one until the silence.",
        "He left a tape recorder running in the stairwell all night, hoping to catch the ghost.",
        "The recording has footsteps coming up from the basement at 12:52, keys jingling, and then the booth door.",
      ],
      hides: [],
      testimony: [
        {
          clueId: "t_caleb_library",
          round: 1,
          say: "I was in the record library with Ms Voss, honestly, twenty to one until it all went quiet. We were pulling the two o'clock records. I didn't even hear the whisper until June played it back.",
        },
        {
          clueId: "t_caleb_tape",
          round: 2,
          say: "Okay, so, I left my recorder running in the stairwell to catch Walt. Honestly. And it caught something. 12:52, footsteps coming up from the basement, keys jingling, and then the booth door. Ghosts don't carry keys.",
        },
      ],
      deflect: [
        "I only wanted to record him. Walt, I mean. I never thought anything would actually happen.",
        "Honestly, that's everything. Can I have my recorder back?",
      ],
    },
    {
      id: "hart",
      name: "Reverend Silas Hart",
      role: "The caller",
      bio: "Phones the show most nights. Tonight he drove up through the storm to speak to Lenny in person.",
      voice: "Grave, measured, old-fashioned. Speaks in complete sentences and is in no hurry.",
      knows: [
        "He came to ask Lenny not to make a show of a dead man on the anniversary.",
        "He sat in the lobby from half past twelve. Nobody came or went by the front door.",
        "At about ten to one he saw a man in a yellow rain slicker cross from the transmitter shed to the side door.",
      ],
      hides: [],
      testimony: [
        {
          clueId: "t_hart_lobby",
          round: 1,
          say: "I came to ask him to let Walter Brenner rest. I sat in the lobby from half past twelve waiting for the record to end. Nobody passed me, in or out, by the front door.",
        },
        {
          clueId: "t_hart_slicker",
          round: 2,
          say: "One thing I did see, through the lobby window. At about ten minutes to one a man in a yellow slicker crossed the yard from the transmitter shed to the side door. He had his head down against the rain.",
        },
      ],
      deflect: [
        "I have told you what I witnessed. I will not guess at the rest.",
        "I came here to prevent a wrong. I was too late for a worse one.",
      ],
    },
  ],
  locations: [
    {
      id: "booth",
      name: "On-air booth",
      blurb: "One microphone, one chair, a spilled coffee, and a record still turning.",
      clues: [
        { clueId: "c_mic", round: 1 },
        { clueId: "c_cart", round: 2 },
      ],
    },
    {
      id: "control",
      name: "Control room",
      blurb: "June's side of the glass: the board, the phones and the breaker panel.",
      clues: [
        { clueId: "c_log", round: 1 },
        { clueId: "c_breaker", round: 2 },
      ],
    },
    {
      id: "office",
      name: "Lenny's office",
      blurb: "Nineteen years of fan mail, and a desk with one locked drawer.",
      clues: [
        { clueId: "c_contract", round: 1 },
        { clueId: "c_notes", round: 2 },
      ],
    },
    {
      id: "basement",
      name: "Basement",
      blurb: "The generator, the workbench, and thirty years of spare parts.",
      clues: [
        { clueId: "c_spool", round: 1 },
        { clueId: "c_generator", round: 2 },
      ],
    },
    {
      id: "shed",
      name: "Transmitter shed",
      blurb: "Across the yard at the foot of the tower. Too wild to reach until the rain eases.",
      clues: [
        { clueId: "c_sheet", round: 2 },
        { clueId: "c_slicker", round: 3 },
      ],
    },
  ],
  clues: {
    c_mic: {
      id: "c_mic",
      kind: "object",
      title: "The microphone",
      text: "Its steel body is scorched where a hand would grip it. A bare copper wire runs from the stand down under the carpet. Lenny's coffee is spilled across the metal desk he was leaning on.",
    },
    c_cart: {
      id: "c_cart",
      kind: "object",
      title: "A tape cartridge",
      text: "Still in the booth's cart machine. Played back, a voice whispers: \"Lenny… come closer.\" Pencilled on the spine in neat capitals: TEST, D.P.",
    },
    c_log: {
      id: "c_log",
      kind: "document",
      title: "The call log",
      text: "Line two, in June's hand: caller on from 12:50 to 1:01. The logging tape agrees. She did not leave the board.",
    },
    c_breaker: {
      id: "c_breaker",
      kind: "object",
      title: "The breaker panel",
      text: "The breaker for the booth microphone circuit has been pulled and a solid copper slug fitted in its place. That circuit can no longer trip. The panel was locked.",
    },
    c_contract: {
      id: "c_contract",
      kind: "document",
      title: "A sale contract",
      text: "Mara Voss to Meridian Broadcasting. Unsigned. Clause nine: the sale is void without the signature of L. Voss, holder of thirty percent.",
    },
    c_notes: {
      id: "c_notes",
      kind: "document",
      title: "Lenny's show notes",
      text: "\"1:00, WHO KILLED WALT BRENNER? Not the storm. Not a ghost. The ground check was skipped and the sheet was signed anyway. Signed D.P. I have the sheet.\" The drawer they were in has been forced, and the sheet is gone.",
    },
    c_spool: {
      id: "c_spool",
      kind: "object",
      title: "A spool of copper wire",
      text: "On the workbench, with wire cutters beside it. The cut end is bright and fresh.",
    },
    c_generator: {
      id: "c_generator",
      kind: "document",
      title: "The generator log",
      text: "Last entry 11:05 pm. There is dust on the control lever and the fuel cap. Nobody has touched this machine since before midnight.",
    },
    c_sheet: {
      id: "c_sheet",
      kind: "document",
      title: "A maintenance sheet, 1979",
      text: "Hidden in a biscuit tin behind the transmitter. Booth wiring, the night Walt Brenner died. Ground check: the box is empty. Approved for air: D. Pruitt.",
    },
    c_slicker: {
      id: "c_slicker",
      kind: "object",
      title: "A yellow slicker",
      text: "Hanging inside the shed door, still dripping. The name tape in the collar reads PRUITT.",
    },
    t_june_reveal: {
      id: "t_june_reveal",
      kind: "testimony",
      title: "June: the one o'clock reveal",
      text: "Lenny planned to reveal on air at one o'clock how Walt Brenner really died. His notes were locked in his office desk.",
    },
    t_june_mic: {
      id: "t_june_mic",
      kind: "testimony",
      title: "June: Dale alone in the booth",
      text: "At midnight Dale spent ten minutes alone in the booth 'checking the microphone' and told June to stay out.",
    },
    t_dale_generator: {
      id: "t_dale_generator",
      kind: "testimony",
      title: "Dale: with the generator",
      text: "He says he was in the basement tending the generator from a quarter to one until five past.",
    },
    t_dale_sheet: {
      id: "t_dale_sheet",
      kind: "testimony",
      title: "Dale: \"So I signed that sheet\"",
      text: "Shown the 1979 sheet, he admits he signed it, and calls Walt Brenner's death an accident.",
    },
    t_mara_sale: {
      id: "t_mara_sale",
      kind: "testimony",
      title: "Mara: the sale needed Lenny",
      text: "She and Lenny fought about selling the station, but the sale needed his signature. His death stops it.",
    },
    t_mara_click: {
      id: "t_mara_click",
      kind: "testimony",
      title: "Mara: the cart machine clicked",
      text: "She heard the cart machine click before and after the whisper. The voice was a tape.",
    },
    t_caleb_library: {
      id: "t_caleb_library",
      kind: "testimony",
      title: "Caleb: in the record library",
      text: "He was in the record library with Mara Voss from twenty to one until the silence.",
    },
    t_caleb_tape: {
      id: "t_caleb_tape",
      kind: "testimony",
      title: "Caleb: the stairwell recording",
      text: "His recorder caught footsteps coming up from the basement at 12:52, keys jingling, then the booth door.",
    },
    t_hart_lobby: {
      id: "t_hart_lobby",
      kind: "testimony",
      title: "Rev. Hart: the front door",
      text: "He sat in the lobby from half past twelve. Nobody came or went by the front door.",
    },
    t_hart_slicker: {
      id: "t_hart_slicker",
      kind: "testimony",
      title: "Rev. Hart: the yellow slicker",
      text: "At about ten to one a man in a yellow slicker crossed from the transmitter shed to the side door.",
    },
    d_legend: {
      id: "d_legend",
      kind: "document",
      title: "A newspaper clipping, 1979",
      text: "\"WKXR engineer Walter Brenner, 44, was killed by an electrical fault in the on-air booth during Tuesday's storm. The station called it a tragic accident.\"",
    },
    d_playlist: {
      id: "d_playlist",
      kind: "document",
      title: "The running order",
      text: "12:56, one record, four minutes. Lenny's own note beside it: \"back on mic at 1:00 sharp.\" The whisper went out at 12:58.",
    },
    d_road: {
      id: "d_road",
      kind: "document",
      title: "A county road bulletin",
      text: "Tolland Hill Road closed by flooding from 12:35 am. Whoever was in the building then is in it now.",
    },
    d_burn: {
      id: "d_burn",
      kind: "testimony",
      title: "June's first look at the body",
      text: "\"There's a burn across his right palm and another on his lip. He didn't have a heart attack. He took hold of something live.\"",
    },
    d_keys: {
      id: "d_keys",
      kind: "document",
      title: "The key register",
      text: "Basement and breaker panel: one set, signed out to the chief engineer since 1961. No copies.",
    },
    d_wire: {
      id: "d_wire",
      kind: "object",
      title: "Two pieces of wire",
      text: "The wire under the booth carpet and the wire on the basement spool are the same gauge, and the cut ends fit together.",
    },
    d_pension: {
      id: "d_pension",
      kind: "document",
      title: "A letter from head office",
      text: "To D. Pruitt: his pension vests in nine weeks, \"subject to a clean safety record over the full term of service\".",
    },
    d_fuse: {
      id: "d_fuse",
      kind: "testimony",
      title: "The plough driver, by radio",
      text: "\"Your tower light never flickered once tonight. Whatever's wrong up there, it isn't the storm in your wires.\"",
    },
    d_feather: {
      id: "d_feather",
      kind: "object",
      title: "A black feather",
      text: "Taped inside the lid of the cart machine: one black-and-white feather and a card that reads, \"The Magpie sees.\" The tape is older than tonight's dust.",
    },
  },
  dealt: [
    ["d_legend", "d_playlist", "d_road"],
    ["d_burn", "d_keys", "d_wire"],
    ["d_pension", "d_fuse", "d_feather"],
  ],
  motives: [
    { id: "truth", label: "To keep the truth about 1979 off the air" },
    { id: "sale", label: "To push through the sale of the station" },
    { id: "show", label: "To take over The Night Owl Hour" },
    { id: "dead", label: "To punish him for mocking the dead" },
  ],
  methods: [
    { id: "mic", label: "Mains current wired into the microphone" },
    { id: "coffee", label: "Poison in his coffee" },
    { id: "cable", label: "Strangled with a headphone cable" },
    { id: "fright", label: "Frightened into a heart attack" },
  ],
  solution: {
    culprit: "dale",
    motive: "truth",
    method: "mic",
    story: [
      "In 1979 Dale Pruitt skipped a ground check, signed the sheet anyway, and Walt Brenner died at that microphone. For ten years the station called it the storm, and then it called it a ghost.",
      "Lenny Voss found the sheet. At one o'clock tonight, on the anniversary, he was going to read it on the air. Nine weeks before Dale's pension.",
      "At midnight Dale sent June out of the booth, ran a bare wire from the mains to the microphone stand, and fitted a copper slug in the breaker so the circuit could not trip. He loaded a cartridge he had recorded himself.",
      "At 12:52 he came up from the basement, keys jingling, and started the tape. At 12:58 the whisper told Lenny to come closer. Lenny, leaning on a wet steel desk, took hold of the microphone.",
      "Dale forced the desk drawer, hid the sheet in the transmitter shed, and hung up his slicker. He never went near the generator at all.",
    ],
    keyClues: ["c_mic", "c_cart", "c_notes"],
  },
  feather:
    "One thing nobody at WKXR could explain: the feather in the cart machine had been there for days. Someone knew this was coming.",
};
