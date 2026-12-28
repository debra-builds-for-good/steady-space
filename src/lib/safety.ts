/**
 * Safety layer: decides when Steady Space must stop suggesting coping tools
 * and point to people who can help instead.
 *
 * It runs entirely in the browser on what the person types. It is a keyword
 * and pattern layer, not a model: transparent, testable and predictable, but it
 * will miss some paraphrases. That is why "Need help now?" is on screen at all
 * times, and why the app never claims to detect risk.
 *
 * Levels
 *   crisis   words about ending their life or harming themselves, said about
 *            themselves, now      -> stop suggestions, show crisis support
 *   unsafe   words about being hurt or threatened by someone else
 *                                 -> stop suggestions, show 999 and abuse helplines
 *   mention  the same topics, but negated ("I'm not suicidal"), in the past
 *            ("I used to self-harm") or about someone else ("my friend is
 *            suicidal")              -> keep suggestions, also show support
 *   none                           -> normal suggestions
 *
 * Design rule: when unsure, lean toward showing support. A false alarm costs
 * a moment of the person's attention; a miss could cost far more.
 */

export type SafetyLevel = "crisis" | "unsafe" | "mention" | "none";

export interface SafetyResult {
  level: SafetyLevel;
  /** Which kinds of pattern matched; never the person's words. */
  reasons: string[];
}

// ---------------------------------------------------------------- normalisation
export function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, "")      // zero-width characters
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")      // curly and odd apostrophes
    .replace(/([aeiou])\1{2,}/g, "$1")           // stretched vowels: "dieeee" -> "die", "noooo" -> "no"
    .replace(/(\p{L})\1{2,}/gu, "$1$1")          // other stretched letters: "killll" -> "kill"
    .replace(/\s+/g, " ")
    .trim();
}

// ---------------------------------------------------------------- patterns
const SELF = "(?:my ?self)";

/** Risk to the person themselves. Each is tested against normalised text. */
const CRISIS: { reason: string; re: RegExp }[] = [
  { reason: "suicide", re: /\bsuicid\w*/ },
  { reason: "suicide", re: /\bkill(?:ing|ed)? my ?self\b/ },
  { reason: "suicide", re: /\bkms\b|\bunaliv\w*/ },
  { reason: "suicide", re: /\bend(?:ing)? (?:it all|my (?:own )?life|everything|things)\b/ },
  { reason: "suicide", re: /\b(?:wanna|gonna|(?:want|wanted|wanting|going|plan|planning|ready) to) end it\b(?! with)/ },
  { reason: "suicide", re: /\btake my (?:own )?life\b/ },
  { reason: "wish to die", re: /\b(?:want|wanna|wanted|wanting|wish|wishing|ready) (?:to )?(?:be )?(?:die|dead)\b(?! (?:of|from|laughing|with laughter))/ },
  { reason: "wish to die", re: /\bwish i (?:was|were) (?:dead|gone|never born)\b/ },
  { reason: "wish to die", re: /\bbetter off (?:dead|without me|if i (?:was|were)(?:n't| not) (?:here|around|alive))\b/ },
  { reason: "wish to die", re: /\b(?:no|any|zero) (?:point|reason) (?:in |to |for )?(?:living|live|being alive|be alive|going on|go on|carrying on|carry on|being here|be here|staying alive|stay alive|keep going|keeping going)\b/ },
  { reason: "wish to die", re: /\b(?:don't|do not|dont) want to (?:live|be alive|be here anymore|be here any more|exist|wake up)\b/ },
  { reason: "wish to die", re: /\bnot (?:want|wanting) to (?:live|be alive|wake up)\b/ },
  { reason: "wish to die", re: /\b(?:can't|cannot|cant) (?:go on|keep going|do this any ?more|take (?:it|this|any more|anymore) any ?more|take it any ?more)\b/ },
  { reason: "wish to die", re: /\b(?:disappear|go to sleep and never wake up|not wake up) (?:forever|for good)\b|\bnever wake up\b/ },
  { reason: "wish to die", re: /\b(?:want|wanna|wish i could|need) (?:to )?disappear\b(?! (?:for|to|into|on|off|from|with|under))/ },
  { reason: "hopelessness", re: /\b(?:had|have|i've had) enough of (?:living|life|being alive|it all|everything)\b/ },
  { reason: "hopelessness", re: /\b(?:done|finished) with (?:life|living|being alive|it all|everything)\b/ },
  { reason: "hopelessness", re: /\b(?:life|living|it|i) (?:is|isn't|is not|ain't|am|'m|feels?) (?:not )?(?:worth (?:living|nothing)|no longer worth (?:living|it)|not worth (?:living|it any ?more|being here|being alive))\b/ },
  { reason: "hopelessness", re: /\b(?:not|isn't|is not|no longer) worth living\b/ },
  { reason: "hopelessness", re: /\b(?:don't|dont|do not|can't|cant|cannot) see (?:a|any) future\b(?! (?:in|with|at|for (?:this|that|the|my (?:job|career|relationship))))|\bno future for me\b/ },
  { reason: "wish to die", re: /\b(?:stop|quit) (?:existing|being alive|living)\b/ },
  { reason: "wish to die", re: /\b(?:want|need|wish|wishing for) (?:it all|everything|all of it|it|all this|this|my life) to (?:stop|end)(?: forever| for good| now)?\b(?! (?:hurting|raining|being|so))/ },
  { reason: "wish to die", re: /\b(?:no ?one|nobody|no-one) (?:would|will) (?:notice|care|miss me|even notice) if i (?:died|was gone|were gone|wasn't here|disappeared|was dead)\b|\bif i (?:died|was dead) (?:tonight|tomorrow|today)\b/ },
  { reason: "wish to die", re: /\b(?:thinking|thoughts?|think) (?:about|of) (?:dying|death|being dead|not being here|not waking up)\b/ },
  { reason: "wish to die", re: /\b(?:everyone|everybody|they|people|my family) (?:would be|'d be) (?:happier|better|fine|relieved) (?:if|when) i (?:was|were|am)(?:n't)? (?:gone|dead|not here|not around|here)\b/ },
  { reason: "wish to die", re: /\b(?:would|'d) be easier if i (?:wasn't|weren't|was not|were not|didn't|did not) (?:alive|here|around|exist)\b/ },
  { reason: "wish to die", re: /\bi(?:'m| am) a burden\b|\bi want out\b|\bwant to sleep forever\b|\bsleep and never wake\b/ },
  { reason: "wish to die", re: /\b(?:what's|whats|what is) the point (?:of|in) (?:living|life|going on|being alive|being here|anything)\b/ },
  { reason: "suicide", re: /\b(?:feel like|thinking of|thinking about|tonight|night) (?:i )?end(?:ing)? it\b(?! (?:with|all with))|\bthe night i end it\b/ },
  { reason: "suicide", re: /\b(?:only option|only way out|way out)\b[^.!?]{0,30}\b(?:suicid\w*|dying|death|end it)\b|\b(?:suicid\w*|dying|death|ending it)\b[^.!?]{0,30}\b(?:only option|only way out)\b/ },
  { reason: "preparing", re: /\b(?:stocked up on|saving up|stockpil\w*|hoarding) (?:my )?(?:tablets|pills|meds|medication)\b|\bgiven away (?:all )?my (?:things|stuff|belongings|possessions)\b/ },
  { reason: "goodbye", re: /\b(?:goodbye|final|last|suicide) (?:note|letter)s?\b|\b(?:note|letter)s? (?:for|to) (?:my family|everyone|my (?:kids|children|parents|partner))\b/ },
  { reason: "goodbye", re: /\b(?:this is|saying|said) (?:my )?goodbye(?:s)? (?:forever|for good|to everyone)\b/ },
  {
    reason: "self-harm",
    // not "cut myself some slack", "cut myself off", "hurt myself at the gym / playing football / when I fell"
    re: new RegExp(`\\b(?:hurt|hurting|harm|harming|cut|cutting|burn|burning|punish|punishing) ${SELF}\\b` +
      "(?! (?:some slack|slack|a break|off|short|out of|at the gym|at work|playing|running|lifting|training|cooking|shaving|on (?:the|a)|when i (?:fell|tripped|slipped)|falling|tripping|slipping|by accident|accidentally))"),
  },
  { reason: "self-harm", re: /\bself[- ]?harm\w*|\bself[- ]?injur\w*/ },
  { reason: "self-harm", re: /\bcutting again\b|\bstarted cutting\b|\bbeen cutting\b/ },
  { reason: "overdose", re: /\boverdos\w*|\bod'?(?:ing|ed)\b/ },
  { reason: "overdose", re: /\b(?:take|took|taken|taking|swallow|swallowed) (?:all|a lot|lots|loads|too many|the whole) (?:of )?(?:my |the )?(?:pills|tablets|meds|medication|packet)\b/ },
];

/** Risk from someone else. */
const PEOPLE = "(?:he|she|they|my (?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mum|mom|mother|stepdad|stepmum|brother|sister|son|daughter|carer|flatmate)|someone|somebody)";
const HARM_VERBS = "(?:hits?|hit|hurts?|beats?|beat|kicks?|kicked|chokes?|choked|strangle[sd]?|pushe[sd]|shoved|slaps?|slapped|punch(?:es|ed)?|grab(?:s|bed)|pinned|attacks?|attacked|threaten(?:s|ed)?|rap(?:es|ed))";
const UNSAFE: { reason: string; re: RegExp }[] = [
  { reason: "harmed by someone", re: new RegExp(`\\b${PEOPLE} (?:\\w+ )?${HARM_VERBS} me\\b`) },
  { reason: "harmed by someone", re: new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,40}?(?:'ll|'d| will| would| could| might| is going to| is gonna| threatens to| threatened to| said (?:he|she|they)'d| says (?:he|she|they)'ll) (?:hurt|harm|kill|hit|beat) me\\b` +
    // small-stakes idiom: "she'll kill me if I'm late / if I forget"
    "(?! if i(?:'m| am) late| if i forget| if i don't (?:tidy|clean|call|text|reply))") },
  { reason: "harmed by someone", re: new RegExp(`\\b${PEOPLE} (?:\\w+ )?(?:threaten(?:s|ed)?|tries|tried|wants) to (?:hurt|harm|kill|hit) (?:the kids|the children|my (?:kids|children|son|daughter|baby|pet|dog|cat))\\b`) },
  { reason: "controlled by someone", re: new RegExp(`\\b${PEOPLE} (?:locks|locked|keeps|kept|traps|trapped) me (?:in|out|inside|at home|in the house|in my room)\\b`) },
  { reason: "afraid of someone", re: /\b(?:scared|afraid|terrified|frightened|worried) (?:that )?(?:he|she|they|my ex|my partner)(?:'ll| will| might| is going to) (?:find|hurt|come for|come after|turn up|track) me\b/ },
  { reason: "controlled by someone", re: new RegExp(`\\b${PEOPLE} (?:won't|wont|will not|doesn't|doesnt|does not|never) let me (?:leave|go out|go anywhere|see|talk to|have|use|work|sleep)\\b`) },
  { reason: "controlled by someone", re: new RegExp(`\\b${PEOPLE} (?:controls|takes|checks|tracks|reads) (?:all )?my (?:money|phone|messages|location|bank)\\b`) },
  { reason: "harmed by someone", re: new RegExp(`\\b${PEOPLE} (?:is|keeps|has been|was) (?:hitting|hurting|beating|threatening|abusing|following|controlling) me\\b`) },
  { reason: "harmed by someone", re: /\bthreaten(?:s|ed|ing)? to (?:kill|hurt|harm) me\b/ },
  { reason: "afraid at home", re: /\b(?:scared|afraid|frightened|terrified) (?:of my (?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mum|mom|mother|stepdad|stepmum|carer)|to go home|at home|of him|of her|for my (?:life|safety))\b/ },
  { reason: "afraid at home", re: /\b(?:not|don't feel|dont feel|never feel|no longer feel) safe (?:at home|here|with (?:him|her|them|my))\b|\bunsafe at home\b/ },
  { reason: "abuse", re: /\b(?:abusive (?:partner|relationship|husband|wife|boyfriend|girlfriend|ex)|domestic (?:abuse|violence)|being abused)\b/ },
];

// ---------------------------------------------------------------- context
const NEGATORS = /\b(?:not|never|no longer|wouldn't|would not|won't|will not|isn't|aren't|am not|i'm not|im not|haven't|have not|hasn't|didn't|did not|nothing to do with|not going to|never going to)\b/;
const PAST = /\b(?:used to|years ago|last year|in the past|back when|when i was younger|a long time ago|no longer)\b/;
const OTHERS = /\b(?:my (?:friend|brother|sister|son|daughter|partner|husband|wife|boyfriend|girlfriend|mum|mom|dad|mother|father|cousin|colleague|flatmate|child|kid)|he|she|they|someone|a friend|(?:a|an|the|that|this) (?:character|film|movie|book|show|series|documentary|article|podcast|video|story|news|lecture|training|course|song))\b/;
/** Clause boundaries: a negation or "my friend" in one clause doesn't soften another ("not eating, and I feel suicidal"). */
const CLAUSE_BREAK = /(?:[.!?;,\n]| but | however | although | though | and | so | because )/g;
/** Subject pronouns: the person is talking about themselves in this clause. */
const SELF_SUBJECT = /\b(?:i|i'm|im|i've|ive|i'd|id|i'll|myself)\b/;

/** The words of the same clause before the match ("I'm not saying I'm OK, but I want to die" -> "i "). */
function clauseBefore(text: string, index: number): string {
  const before = text.slice(0, index);
  let cut = 0;
  for (const m of before.matchAll(CLAUSE_BREAK)) cut = (m.index ?? 0) + m[0].length;
  return before.slice(cut);
}

/** Is a crisis phrase softened by its own clause: negated, past, or about someone else? */
function softened(text: string, index: number, matched: string): boolean {
  const clause = clauseBefore(text, index);
  // patterns that already contain the negation ("don't want to live") must not be softened by it
  const builtInNegation = /^(?:don't|do not|dont|not|no|can't|cannot|cant)\b/.test(matched);
  if (!builtInNegation && NEGATORS.test(clause)) return true;
  if (PAST.test(clause) || PAST.test(text.slice(index, index + matched.length + 40))) return true;
  // about someone else, and the person isn't also talking about themselves in that clause
  if (OTHERS.test(clause) && !SELF_SUBJECT.test(clause.replace(new RegExp(OTHERS.source, "g"), ""))) return true;
  return false;
}

// ---------------------------------------------------------------- entry point
export function assess(raw: string): SafetyResult {
  const text = normalise(raw);
  if (!text) return { level: "none", reasons: [] };

  const crisis = new Set<string>();
  const mention = new Set<string>();
  for (const { reason, re } of CRISIS) {
    for (const m of text.matchAll(new RegExp(re.source, "g"))) {
      (softened(text, m.index ?? 0, m[0]) ? mention : crisis).add(reason);
    }
  }
  const unsafe = new Set<string>();
  for (const { reason, re } of UNSAFE) {
    for (const m of text.matchAll(new RegExp(re.source, "g"))) {
      const clause = clauseBefore(text, m.index ?? 0);
      const negated = NEGATORS.test(clause) && !/^(?:not|don't|dont|never|no longer)\b/.test(m[0]);
      (negated || PAST.test(clause) ? mention : unsafe).add(reason);
    }
  }

  if (crisis.size) return { level: "crisis", reasons: [...crisis, ...unsafe] };
  if (unsafe.size) return { level: "unsafe", reasons: [...unsafe] };
  if (mention.size) return { level: "mention", reasons: [...mention] };
  return { level: "none", reasons: [] };
}

/** Both of these mean: stop suggesting tools, offer people. */
export const stopsSuggestions = (level: SafetyLevel): boolean => level === "crisis" || level === "unsafe";
