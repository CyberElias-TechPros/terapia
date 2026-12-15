/**
 * Lessons and the lists the exercises use.
 *
 * CLINICAL REVIEW: every lesson below was written from standard, widely taught CBT self-help
 * material. None has been reviewed by a qualified clinician, so each `review` says 'draft'.
 * The owner published them as they are on 15 December 2026; the app does not show a draft
 * label, and the About page says they have not been reviewed. When a clinician has reviewed
 * a lesson, set its `review` to { status: 'approved', reviewer: 'Name, qualification',
 * date: 'YYYY-MM-DD' } and the lesson will name the reviewer. Never set 'approved' for a
 * review that has not happened.
 *
 * Writing rules: plain words, short sentences, examples from everyday Nigerian life, no
 * diagnosis, no promise of results, no pressure.
 *
 * SCRIPTURE: Terapia is Christian and faith-based. Each lesson pairs its CBT skill with one
 * passage, given in five translations the reader can choose between (KJV, NKJV, NIV, NLT,
 * MSG). The words are copied from a Bible text, never typed from memory, and never altered.
 * A line break in a text is the translation's own line break (poetry). The Message groups
 * verses, so its `ref` names the verses the words are taken from and `part` is true.
 * `reflect` says what the passage says and how it sits beside the skill, in words that hold
 * for all five translations. It invites; it never tells a reader what they must feel or
 * believe, never treats distress as a lack of faith, and never promises an outcome. The
 * pairing is part of the draft: the clinician reviews it with the lesson, and a Scripture
 * reader the owner names (SCRIPTURE_READER) checks each passage in its context, and each of
 * the 45 texts against a printed Bible. The reflection is written in Terapia's teaching
 * voice and is labelled with its name (TEACHING_VOICE in site.ts).
 */

export type VersionId = 'KJV' | 'NKJV' | 'NIV' | 'NLT' | 'MSG'

/**
 * The translations a reader can choose between. KJV is in the public domain. The other four
 * are quoted under their publishers' standing permission to quote a limited number of verses
 * (500, or 1,000 for the NKJV; never a whole book; under a quarter of the work), which
 * requires the notice below to be shown. The lesson shows the notice of the translation on
 * screen and the About page lists all four. Read the publishers' terms again before Terapia
 * charges money or quotes many more passages.
 */
export const BIBLE_VERSIONS: { id: VersionId; name: string; notice: string | null }[] = [
  { id: 'KJV', name: 'King James Version', notice: null },
  { id: 'NKJV', name: 'New King James Version', notice: 'Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved.' },
  {
    id: 'NIV',
    name: 'New International Version',
    notice: 'Scripture quotations taken from The Holy Bible, New International Version® NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.™ Used by permission. All rights reserved worldwide.',
  },
  {
    id: 'NLT',
    name: 'New Living Translation',
    notice:
      'Scripture quotations marked (NLT) are taken from the Holy Bible, New Living Translation, copyright © 1996, 2004, 2015 by Tyndale House Foundation. Used by permission of Tyndale House Publishers, Carol Stream, Illinois 60188. All rights reserved.',
  },
  {
    id: 'MSG',
    name: 'The Message',
    notice:
      'Scripture quotations marked MSG are taken from The Message, copyright © 1993, 2002, 2018 by Eugene H. Peterson. Used by permission of NavPress. All rights reserved. Represented by Tyndale House Publishers.',
  },
]
export const DEFAULT_VERSION: VersionId = 'KJV'
export const isVersionId = (value: unknown): value is VersionId => BIBLE_VERSIONS.some((v) => v.id === value)

/**
 * The person who has read each passage in its context beside its lesson and compared every
 * translation with a printed Bible. Both stay null until the owner names that person and the
 * check is done; then each lesson shows the name and the date.
 */
export const SCRIPTURE_READER: { name: string | null; checkedOn: string | null } = { name: null, checkedOn: null }

export interface Passage {
  /** Book, chapter and verse as this translation numbers them, for example "Romans 12:2". */
  ref: string
  /** The exact words of this translation. */
  text: string
  /** True when the words are some of the sentences of the verses named in `ref`, not all. The Message groups verses. */
  part?: boolean
}

export interface Scripture {
  versions: Record<VersionId, Passage>
  /** Two or three plain sentences: what the passage says, and how it sits beside the skill. */
  reflect: string
}

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'example'; title: string; text: string }
  | { type: 'note'; text: string }

export interface CheckQuestion {
  question: string
  options: string[]
  /** Index of the best answer. */
  answer: number
  explain: string
}

export interface Review {
  status: 'draft' | 'approved'
  reviewer: string | null
  date: string | null
}

export interface Lesson {
  slug: string
  level: 1 | 2 | 3 | 4 | 5
  title: string
  summary: string
  minutes: number
  blocks: Block[]
  /** The passage read beside this lesson's skill. */
  scripture: Scripture
  check: CheckQuestion[]
  /** Something to try straight after reading. */
  tryNext: { label: string; href: string } | null
  review: Review
}

export const LEVELS: { level: Lesson['level']; title: string; about: string }[] = [
  { level: 1, title: 'Understanding yourself', about: 'What CBT is, and how thoughts, feelings and actions connect.' },
  { level: 2, title: 'Recognising patterns', about: 'Catching quick thoughts and the shapes they often take.' },
  { level: 3, title: 'Changing perspectives', about: 'Weighing a thought fairly and finding a steadier view.' },
  { level: 4, title: 'Changing behaviours', about: 'Small actions and step-by-step problem solving.' },
  { level: 5, title: 'Building independence', about: 'Keeping the skills going in your own way.' },
]

const DRAFT: Review = { status: 'draft', reviewer: null, date: null }

export const LESSONS: Lesson[] = [
  {
    slug: 'what-cbt-is',
    level: 1,
    title: 'What CBT is, and what Terapia is not',
    summary: 'A short, honest introduction before you start.',
    minutes: 4,
    blocks: [
      {
        type: 'p',
        text: 'Cognitive Behavioural Therapy, or CBT, is a practical way of looking at how you think, how you feel and what you do. It starts from a simple idea: these three affect each other, and a small change in one can shift the others.',
      },
      {
        type: 'p',
        text: 'CBT is a set of skills. Like any skill, it is learned by trying it, not by reading about it. That is why Terapia mixes short lessons with exercises you can do in a few minutes.',
      },
      { type: 'h', text: 'What you will find here' },
      {
        type: 'list',
        items: [
          'Short lessons that explain one idea at a time.',
          'Thought records, for looking closely at one upsetting thought.',
          'Small steps and problem solving, for doing something about it.',
          'Grounding and breathing, for moments when everything feels too much.',
          'A mood check-in and a journal, if you want them. Both are optional.',
        ],
      },
      { type: 'h', text: 'What Terapia is not' },
      {
        type: 'list',
        items: [
          'It is not therapy, and it is not a therapist. Nobody reads what you write.',
          'It does not diagnose anything and it does not give advice about medicine.',
          'It is not an emergency service. Nobody is watching this app in real time.',
        ],
      },
      {
        type: 'note',
        text: 'If things feel heavy, or you are thinking about harming yourself, please open Crisis support at the top of any screen. Speaking to a person matters more than finishing a lesson.',
      },
      {
        type: 'p',
        text: 'Go at your own pace. There are no streaks and nothing is graded. Skipping a day, or a month, is not failing.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Romans 12:2', text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind, that ye may prove what is that good, and acceptable, and perfect, will of God.' },
        NKJV: { ref: 'Romans 12:2', text: 'And do not be conformed to this world, but be transformed by the renewing of your mind, that you may prove what is that good and acceptable and perfect will of God.' },
        NIV: { ref: 'Romans 12:2', text: 'Do not conform to the pattern of this world, but be transformed by the renewing of your mind. Then you will be able to test and approve what God’s will is—his good, pleasing and perfect will.' },
        NLT: { ref: 'Romans 12:2', text: 'Don’t copy the behavior and customs of this world, but let God transform you into a new person by changing the way you think. Then you will learn to know God’s will for you, which is good and pleasing and perfect.' },
        MSG: { ref: 'Romans 12:1-2', text: 'Don’t become so well-adjusted to your culture that you fit into it without even thinking. Instead, fix your attention on God. You’ll be changed from the inside out.', part: true },
      },
      reflect: 'Paul writes that a person is changed as the mind is made new. CBT works at the same place: the way we think. As you learn these skills, you may find they sit naturally beside what Scripture already says about your thoughts.',
    },
    check: [
      {
        question: 'Which of these best describes CBT?',
        options: [
          'A way of forcing yourself to think positive thoughts',
          'A set of practical skills for noticing and changing patterns in thoughts and actions',
          'A test that tells you what is wrong with you',
        ],
        answer: 1,
        explain: 'CBT is about skills you practise. It does not ask you to pretend things are fine, and it is not a diagnosis.',
      },
      {
        question: 'You feel unsafe tonight. What is the right thing to do?',
        options: ['Finish this lesson first', 'Write about it in the journal and wait', 'Contact a crisis line or a person you trust now'],
        answer: 2,
        explain: 'Terapia is not monitored. A person can help in a way an app cannot. Crisis support is at the top of every screen and is always free.',
      },
    ],
    tryNext: { label: 'Read the next lesson', href: '/learn/thoughts-feelings-actions' },
    review: DRAFT,
  },
  {
    slug: 'thoughts-feelings-actions',
    level: 1,
    title: 'How thoughts, feelings and actions connect',
    summary: 'The CBT triangle, with an everyday example.',
    minutes: 5,
    blocks: [
      {
        type: 'p',
        text: 'Something happens. In a split second, a thought goes through your mind about what it means. That thought brings a feeling, often with a change in your body. Then you do something, or avoid something. What you do can feed the next thought.',
      },
      {
        type: 'list',
        items: [
          'Situation: what happened, as a camera would record it.',
          'Thought: what went through your mind.',
          'Feeling: the emotion, and what you noticed in your body.',
          'Action: what you did, or did not do.',
        ],
      },
      {
        type: 'example',
        title: 'Same situation, two different thoughts',
        text: 'Chidi greets a friend across the road. The friend walks on without answering.\n\nIf Chidi thinks "She is angry with me", he may feel hurt and tense, and avoid her for a week.\n\nIf Chidi thinks "She did not see me, the road is noisy", he may feel fine and send her a message later.\n\nThe situation was the same. The thought changed the feeling and the action.',
      },
      {
        type: 'p',
        text: 'This does not mean feelings are your fault, or that hard situations are "just in your head". Some situations are truly hard. The point is narrower: the meaning we give to a moment is one of the few parts we can look at and sometimes adjust.',
      },
      { type: 'h', text: 'Try noticing, nothing more' },
      {
        type: 'p',
        text: 'For now there is nothing to change. Over the next day or two, when your mood shifts, ask yourself one question: "What was going through my mind just then?" That is the whole exercise.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Proverbs 4:23', text: 'Keep thy heart with all diligence; for out of it are the issues of life.' },
        NKJV: { ref: 'Proverbs 4:23', text: 'Keep your heart with all diligence,\nFor out of it spring the issues of life.' },
        NIV: { ref: 'Proverbs 4:23', text: 'Above all else, guard your heart,\nfor everything you do flows from it.' },
        NLT: { ref: 'Proverbs 4:23', text: 'Guard your heart above all else,\nfor it determines the course of your life.' },
        MSG: { ref: 'Proverbs 4:23-27', text: 'Keep vigilant watch over your heart; that’s where life starts.', part: true },
      },
      reflect: 'The proverb says that what goes on inside a person flows out into the whole of life. This lesson draws the same picture: a thought shapes a feeling, and a feeling shapes what we do. Keeping watch over the heart starts with noticing what is in it.',
    },
    check: [
      {
        question: 'In the CBT triangle, which of these is the "situation"?',
        options: ['"Nobody at work respects me"', '"My manager did not reply to my email today"', 'Feeling anxious and tight in the chest'],
        answer: 1,
        explain: 'The situation is what a camera could record. "Nobody respects me" is a thought about it. Anxiety is the feeling.',
      },
    ],
    tryNext: { label: 'Do a quick mood check-in', href: '/mood' },
    review: DRAFT,
  },
  {
    slug: 'automatic-thoughts',
    level: 2,
    title: 'Catching automatic thoughts',
    summary: 'The quick thoughts that arrive without being invited.',
    minutes: 5,
    blocks: [
      {
        type: 'p',
        text: 'Automatic thoughts are fast. They are often a few words or a picture, they arrive on their own, and they feel like plain facts. Everybody has them all day long. Most are harmless. Some are harsh and not very accurate, and those are the ones worth catching.',
      },
      { type: 'h', text: 'How to spot one' },
      {
        type: 'list',
        items: [
          'Start from the feeling. A sudden drop in mood, or a jump in worry, is a signal that a thought has just passed.',
          'Ask: "What went through my mind just then?"',
          'Write it down as it sounded, in your own words, even if it seems unreasonable on paper.',
          'If it comes as a question ("What if I fail?"), turn it into the statement behind it ("I will fail").',
        ],
      },
      {
        type: 'example',
        title: 'Before an exam',
        text: 'Situation: Amaka opens her notes the night before a paper.\nFeeling: dread, stomach tight.\nAutomatic thought: "I have not covered enough. I am going to fail and disappoint everyone."',
      },
      {
        type: 'p',
        text: 'Catching a thought is not agreeing with it and it is not arguing with it. You are only writing down what was there. A thought that is written down is easier to look at than one that is rushing past.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Psalm 139:23', text: 'Search me, O God, and know my heart: try me, and know my thoughts:' },
        NKJV: { ref: 'Psalm 139:23', text: 'Search me, O God, and know my heart;\nTry me, and know my anxieties;' },
        NIV: { ref: 'Psalm 139:23', text: 'Search me, God, and know my heart;\ntest me and know my anxious thoughts.' },
        NLT: { ref: 'Psalm 139:23', text: 'Search me, O God, and know my heart;\ntest me and know my anxious thoughts.' },
        MSG: { ref: 'Psalm 139:23-24', text: 'Investigate my life, O God, find out everything about me; Cross-examine and test me, get a clear picture of what I’m about;', part: true },
      },
      reflect: 'David asks God to search him and to know his thoughts. He does not hide them or pretend they are tidy. Catching an automatic thought is a small act of the same honesty: you look at what is really there, and you are not alone as you look.',
    },
    check: [
      {
        question: 'What is the most useful first signal that an automatic thought has just happened?',
        options: ['A change in how you feel', 'Someone telling you to cheer up', 'The time of day'],
        answer: 0,
        explain: 'A shift in feeling is the easiest thing to notice. From there you can ask what went through your mind.',
      },
    ],
    tryNext: { label: 'Start a thought record', href: '/thought-records/write' },
    review: DRAFT,
  },
  {
    slug: 'thinking-patterns',
    level: 2,
    title: 'Common thinking patterns',
    summary: 'Eight shapes that upsetting thoughts often take.',
    minutes: 6,
    blocks: [
      {
        type: 'p',
        text: 'When we are stressed, tired or low, thoughts tend to lean in familiar directions. These are sometimes called thinking patterns, or cognitive distortions. Having them does not mean anything is wrong with you. Everyone does this. Naming the pattern simply makes the thought easier to step back from.',
      },
      {
        type: 'list',
        items: [
          'All-or-nothing: seeing only two options. "If it is not perfect, it is a failure."',
          'Catastrophising: jumping to the worst outcome. "If I fail this test, my life is over."',
          'Mind reading: being sure what others think, without asking. "They think I am stupid."',
          'Fortune telling: treating a prediction as a fact. "The interview will go badly."',
          'Should statements: rigid rules for yourself or others. "I should never need help."',
          'Emotional reasoning: "I feel it, so it must be true." "I feel like a burden, so I am one."',
          'Discounting the positive: "That went well, but it does not count."',
          'Labelling: one event becomes a name for yourself. "I made a mistake" turns into "I am useless."',
        ],
      },
      {
        type: 'p',
        text: 'A single thought can fit more than one pattern, and sometimes none. The names are a tool, not a test. If searching for the right label makes you feel worse, skip it. In a thought record the pattern step is always optional.',
      },
      {
        type: 'note',
        text: 'A thought fitting a pattern does not make it false. Sometimes the worry is realistic. The pattern is only a reason to look more carefully.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: '1 Kings 19:14', text: 'And he said, I have been very jealous for the LORD God of hosts: because the children of Israel have forsaken thy covenant, thrown down thine altars, and slain thy prophets with the sword; and I, even I only, am left; and they seek my life, to take it away.' },
        NKJV: { ref: '1 Kings 19:14', text: 'And he said, “I have been very zealous for the LORD God of hosts; because the children of Israel have forsaken Your covenant, torn down Your altars, and killed Your prophets with the sword. I alone am left; and they seek to take my life.”' },
        NIV: { ref: '1 Kings 19:14', text: 'He replied, “I have been very zealous for the LORD God Almighty. The Israelites have rejected your covenant, torn down your altars, and put your prophets to death with the sword. I am the only one left, and now they are trying to kill me too.”' },
        NLT: { ref: '1 Kings 19:14', text: 'He replied again, “I have zealously served the LORD God Almighty. But the people of Israel have broken their covenant with you, torn down your altars, and killed every one of your prophets. I am the only one left, and now they are trying to kill me, too.”' },
        MSG: { ref: '1 Kings 19:13-14', text: 'Elijah said it again, “I’ve been working my heart out for GOD, the GOD-of-the-Angel-Armies, because the people of Israel have abandoned your covenant, destroyed your places of worship, and murdered your prophets. I’m the only one left, and now they’re trying to kill me.”', part: true },
      },
      reflect: 'Elijah was worn out and afraid, and he was sure he was the only one left. A few verses later (verse 18) God tells him there are seven thousand others. Elijah was a faithful man, and still an exhausted mind told him a story that was bigger than the facts. Thinking patterns are common to everyone.',
    },
    check: [
      {
        question: '"My friend has not replied. She must be tired of me." Which pattern fits best?',
        options: ['Mind reading', 'Should statements', 'Discounting the positive'],
        answer: 0,
        explain: 'The thought claims to know what the friend thinks without any word from her.',
      },
      {
        question: 'What should you do if no pattern seems to fit your thought?',
        options: ['Keep searching until one fits', 'Leave it and move on', 'Decide the thought must be true'],
        answer: 1,
        explain: 'The labels are optional. The useful part is looking at the thought, not naming it.',
      },
    ],
    tryNext: { label: 'Start a thought record', href: '/thought-records/write' },
    review: DRAFT,
  },
  {
    slug: 'looking-at-evidence',
    level: 3,
    title: 'Looking at the evidence',
    summary: 'Treating a thought as a guess to be checked.',
    minutes: 5,
    blocks: [
      {
        type: 'p',
        text: 'A thought can feel completely true and still be only part of the picture. In CBT you treat an upsetting thought as a guess, and then check it the way a fair judge would: what supports it, and what does not?',
      },
      { type: 'h', text: 'Evidence that supports the thought' },
      {
        type: 'p',
        text: 'Write down the facts that make the thought seem true. Facts are things that happened and that another person could confirm. Feelings and predictions are real, but they are not evidence.',
      },
      { type: 'h', text: 'Evidence that does not fully support it' },
      {
        type: 'list',
        items: [
          'Has there been a time when this was not true, even slightly?',
          'What would I say to a close friend who had this thought?',
          'What might I be leaving out because of how I feel right now?',
          'If the worst did happen, how would I cope, and who could help?',
        ],
      },
      {
        type: 'example',
        title: 'Amaka the night before her paper',
        text: 'Thought: "I am going to fail and disappoint everyone."\n\nSupports it: I have two topics left. I did poorly in the last test.\n\nDoes not fully support it: I have covered eight topics out of ten. I passed this course last term. My sister said she is proud of how hard I work, whatever the result.',
      },
      {
        type: 'p',
        text: 'You are not trying to prove the thought wrong. You are trying to see all of it. Sometimes the evidence shows a real problem, and then the next step is solving the problem, not changing the thought.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Philippians 4:8', text: 'Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.' },
        NKJV: { ref: 'Philippians 4:8', text: 'Finally, brethren, whatever things are true, whatever things are noble, whatever things are just, whatever things are pure, whatever things are lovely, whatever things are of good report, if there is any virtue and if there is anything praiseworthy—meditate on these things.' },
        NIV: { ref: 'Philippians 4:8', text: 'Finally, brothers and sisters, whatever is true, whatever is noble, whatever is right, whatever is pure, whatever is lovely, whatever is admirable—if anything is excellent or praiseworthy—think about such things.' },
        NLT: { ref: 'Philippians 4:8', text: 'And now, dear brothers and sisters, one final thing. Fix your thoughts on what is true, and honorable, and right, and pure, and lovely, and admirable. Think about things that are excellent and worthy of praise.' },
        MSG: { ref: 'Philippians 4:8-9', text: 'Summing it all up, friends, I’d say you’ll do best by filling your minds and meditating on things true, noble, reputable, authentic, compelling, gracious—the best, not the worst; the beautiful, not the ugly; things to praise, not things to curse.', part: true },
      },
      reflect: 'Paul\'s list begins with what is true. Looking at the evidence is a way of asking that same first question about a thought: is this true? Not is it pleasant, and not is it the worst that could happen, but is it true.',
    },
    check: [
      {
        question: 'Which of these counts as evidence?',
        options: ['"I just know it will go badly"', '"I feel like a failure"', '"I scored 12 out of 30 in the last test"'],
        answer: 2,
        explain: 'Evidence is something that happened and could be confirmed. The other two are a prediction and a feeling.',
      },
    ],
    tryNext: { label: 'Start a thought record', href: '/thought-records/write' },
    review: DRAFT,
  },
  {
    slug: 'balanced-thoughts',
    level: 3,
    title: 'Writing a balanced thought',
    summary: 'A fairer sentence, not a cheerful one.',
    minutes: 4,
    blocks: [
      {
        type: 'p',
        text: 'A balanced thought takes in both sides of the evidence. It is not positive thinking. "Everything will be fine" is no more accurate than "Everything will go wrong", and your mind will not believe it.',
      },
      { type: 'h', text: 'A simple way to build one' },
      {
        type: 'list',
        items: [
          'Start with what is true in the difficult thought.',
          'Add "and" or "but", then what the other evidence shows.',
          'Finish with what you can do next, if there is something.',
        ],
      },
      {
        type: 'example',
        title: 'From automatic thought to balanced thought',
        text: 'Automatic thought: "I am going to fail and disappoint everyone."\n\nBalanced thought: "I have two topics left and I am worried, but I have covered most of the work and I passed this course before. I will revise one topic tonight and one in the morning."',
      },
      {
        type: 'p',
        text: 'A good balanced thought is one you can believe at least a little. After writing it, notice the feeling again. It may drop a little, a lot, or not at all. Any of those is a useful thing to learn, and none of them means you did it wrong.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Lamentations 3:21-23', text: 'This I recall to my mind, therefore have I hope. It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.' },
        NKJV: { ref: 'Lamentations 3:21-23', text: 'This I recall to my mind,\nTherefore I have hope.\nThrough the LORD’s mercies we are not consumed,\nBecause His compassions fail not.\nThey are new every morning;\nGreat is Your faithfulness.' },
        NIV: { ref: 'Lamentations 3:21-23', text: 'Yet this I call to mind\nand therefore I have hope:\nBecause of the LORD’s great love we are not consumed,\nfor his compassions never fail.\nThey are new every morning;\ngreat is your faithfulness.' },
        NLT: { ref: 'Lamentations 3:21-23', text: 'Yet I still dare to hope\nwhen I remember this:\nThe faithful love of the LORD never ends!\nHis mercies never cease.\nGreat is his faithfulness;\nhis mercies begin afresh each morning.' },
        MSG: { ref: 'Lamentations 3:19-24', text: 'But there’s one other thing I remember, and remembering, I keep a grip on hope:\nGOD’s loyal love couldn’t have run out, his merciful love couldn’t have dried up. They’re created new every morning. How great your faithfulness!', part: true },
      },
      reflect: 'These lines come in the middle of a book of grief. The writer does not deny what has happened. He holds the pain and calls something else to mind beside it. A balanced thought does the same: it keeps what is hard and adds what is also true.',
    },
    check: [
      {
        question: 'Which is the most balanced thought?',
        options: [
          '"The presentation will be perfect"',
          '"I may stumble in places, but I know the material and I have practised twice"',
          '"I always ruin presentations"',
        ],
        answer: 1,
        explain: 'It admits the worry, includes the evidence on the other side, and is believable.',
      },
    ],
    tryNext: { label: 'Start a thought record', href: '/thought-records/write' },
    review: DRAFT,
  },
  {
    slug: 'small-steps',
    level: 4,
    title: 'Doing a little before you feel like it',
    summary: 'How small actions can lift a low mood.',
    minutes: 5,
    blocks: [
      {
        type: 'p',
        text: 'When mood is low, people naturally do less. They stop seeing friends, drop hobbies and put things off. Doing less brings fewer good moments, so mood drops further. This loop is common and it is nobody’s fault.',
      },
      {
        type: 'p',
        text: 'One way out is to act first and let the feeling follow. Waiting to feel motivated can take a long time. A small action often brings a little energy with it.',
      },
      { type: 'h', text: 'Choosing a small step' },
      {
        type: 'list',
        items: [
          'Pick something that used to matter to you or used to give you some pleasure.',
          'Make it small enough to do on a bad day. Ten minutes is plenty.',
          'Decide when and where. "After I eat this evening, I will walk to the junction and back."',
          'Afterwards, notice how you feel compared with before. A small change counts.',
        ],
      },
      {
        type: 'example',
        title: 'Three kinds of activity worth mixing',
        text: 'Something that gives a sense of achievement: washing a few clothes, replying to one message.\n\nSomething pleasant: music you like, sitting outside in the evening air.\n\nSomething that connects you to people: calling a cousin, greeting a neighbour.',
      },
      {
        type: 'note',
        text: 'If a step does not happen, that is information, not failure. Make the next one smaller.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Ecclesiastes 11:4', text: 'He that observeth the wind shall not sow; and he that regardeth the clouds shall not reap.' },
        NKJV: { ref: 'Ecclesiastes 11:4', text: 'He who observes the wind will not sow,\nAnd he who regards the clouds will not reap.' },
        NIV: { ref: 'Ecclesiastes 11:4', text: 'Whoever watches the wind will not plant;\nwhoever looks at the clouds will not reap.' },
        NLT: { ref: 'Ecclesiastes 11:4', text: 'Farmers who wait for perfect weather never plant.\nIf they watch every cloud, they never harvest.' },
        MSG: { ref: 'Ecclesiastes 11:3-4', text: 'Don’t sit there watching the wind. Do your own work. Don’t stare at the clouds. Get on with your life.', part: true },
      },
      reflect: 'The farmer who waits for perfect weather never plants. This lesson says something close to it: if we wait until we feel like it, we may wait a long time. A small step, taken in ordinary weather, is still a step.',
    },
    check: [
      {
        question: 'Tunde feels low and has stopped playing football with friends. Which first step fits this lesson best?',
        options: [
          'Wait until he feels like playing again',
          'Promise to play every day this week',
          'Kick a ball around for ten minutes on Saturday morning',
        ],
        answer: 2,
        explain: 'It is small, it has a time, and it does not depend on feeling motivated first.',
      },
    ],
    tryNext: { label: 'Plan a small step', href: '/steps' },
    review: DRAFT,
  },
  {
    slug: 'problem-solving',
    level: 4,
    title: 'Solving a problem step by step',
    summary: 'For worries that point at something real.',
    minutes: 5,
    blocks: [
      {
        type: 'p',
        text: 'Some worries are about real, practical problems: money, a deadline, a difficult conversation. Looking at the evidence will not make those go away. What helps is breaking the problem into steps.',
      },
      {
        type: 'list',
        items: [
          'Name the problem in one plain sentence. If there are several, choose one.',
          'List every option you can think of, without judging them yet. Include the odd ones.',
          'For the two or three best options, write what is good and what is hard about each.',
          'Choose one to try. It does not have to be perfect.',
          'Decide the first small step, and when you will take it.',
          'Afterwards, look at what happened. Keep going, adjust, or try another option.',
        ],
      },
      {
        type: 'example',
        title: 'Rent is due and the money is short',
        text: 'Problem: "I am ₦40,000 short for rent due on the 30th."\n\nOptions: ask the landlord for two weeks; ask my brother for a loan; take extra shifts; sell the old phone.\n\nChosen: speak to the landlord first.\n\nFirst step: call him tomorrow at 10 a.m. and ask for two weeks.',
      },
      {
        type: 'p',
        text: 'Some problems cannot be solved by you alone, or at all. If you reach that point, the aim changes from fixing the problem to looking after yourself while it lasts, and to asking for support.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'James 1:5', text: 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.' },
        NKJV: { ref: 'James 1:5', text: 'If any of you lacks wisdom, let him ask of God, who gives to all liberally and without reproach, and it will be given to him.' },
        NIV: { ref: 'James 1:5', text: 'If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault, and it will be given to you.' },
        NLT: { ref: 'James 1:5', text: 'If you need wisdom, ask our generous God, and he will give it to you. He will not rebuke you for asking.' },
        MSG: { ref: 'James 1:5-8', text: 'If you don’t know what you’re doing, pray to the Father. He loves to help. You’ll get his help, and won’t be condescended to when you ask for it.', part: true },
      },
      reflect: 'James says that God gives wisdom generously, and without finding fault with the one who asks. Working through a problem one step at a time goes well with asking for wisdom. Needing help with a problem is not a failing.',
    },
    check: [
      {
        question: 'When listing options, what should you do at first?',
        options: ['Write only the sensible ones', 'Write everything, and judge later', 'Pick the first one that comes to mind'],
        answer: 1,
        explain: 'Judging too early shuts out ideas. Sorting comes in the next step.',
      },
    ],
    tryNext: { label: 'Work through a problem', href: '/problems/write' },
    review: DRAFT,
  },
  {
    slug: 'keeping-going',
    level: 5,
    title: 'Your own plan for harder days',
    summary: 'Putting what works for you in one place.',
    minutes: 5,
    blocks: [
      {
        type: 'p',
        text: 'Hard days come back. That is ordinary, and it does not undo what you have learned. A short written plan makes it easier to act when thinking clearly is difficult.',
      },
      { type: 'h', text: 'What to put in it' },
      {
        type: 'list',
        items: [
          'My early signs: what I notice first when things are slipping. For example sleeping badly, avoiding calls, snapping at people.',
          'What has helped before: the exercises, activities and people that made a difference.',
          'What tends to make it worse: so I can go gently with those.',
          'Who I can contact: one or two people I trust, and their numbers.',
          'When to get more help: what would tell me this is more than I should handle alone.',
        ],
      },
      {
        type: 'p',
        text: 'Keep the plan somewhere you will find it. "My plan for harder days", under Tools, is one place. A note on your phone or a piece of paper works just as well.',
      },
      {
        type: 'note',
        text: 'Self-help has limits. If your mood stays very low for two weeks or more, if daily life is getting harder to manage, or if you have thoughts of harming yourself, please speak to a doctor or a mental health professional. Crisis support is at the top of every screen.',
      },
      {
        type: 'p',
        text: 'From here on, use the tools in whatever way suits you. Come back to a lesson when it is useful. There is no finishing line.',
      },
    ],
    scripture: {
      versions: {
        KJV: { ref: 'Psalm 46:1', text: 'God is our refuge and strength, a very present help in trouble.' },
        NKJV: { ref: 'Psalm 46:1', text: 'God is our refuge and strength,\nA very present help in trouble.' },
        NIV: { ref: 'Psalm 46:1', text: 'God is our refuge and strength,\nan ever-present help in trouble.' },
        NLT: { ref: 'Psalm 46:1', text: 'God is our refuge and strength,\nalways ready to help in times of trouble.' },
        MSG: { ref: 'Psalm 46:1-3', text: 'God is a safe place to hide, ready to help when we need him.', part: true },
      },
      reflect: 'The psalm does not say trouble will not come. It says where help is found when it does. Your plan for harder days can hold both: what you will do, and who you will turn to, in prayer and among the people around you.',
    },
    check: [
      {
        question: 'A hard week arrives after a good month. What does this lesson suggest?',
        options: ['The skills did not work', 'It is ordinary, and a written plan can help you act', 'You should start every lesson again from the beginning'],
        answer: 1,
        explain: 'Setbacks are expected. The plan exists for exactly this moment.',
      },
    ],
    tryNext: { label: 'Write your plan', href: '/plan' },
    review: DRAFT,
  },
]

export const lessonBySlug = (slug: string) => LESSONS.find((l) => l.slug === slug)

export const ALL_REVIEWED = LESSONS.every((l) => l.review.status === 'approved')

// A lesson may not claim a review without naming who did it and when. This stops the build.
for (const l of LESSONS) {
  if (l.review.status === 'approved' && !(l.review.reviewer && l.review.date)) {
    throw new Error(`Lesson "${l.slug}" is marked approved but names no reviewer or no date. Record both in src/lib/content.ts.`)
  }
}

/** The patterns offered (optionally) in a thought record. Kept in step with the lesson above. */
export const THINKING_PATTERNS = [
  'All-or-nothing',
  'Catastrophising',
  'Mind reading',
  'Fortune telling',
  'Should statements',
  'Emotional reasoning',
  'Discounting the positive',
  'Labelling',
]

/** Feeling words offered in the mood check-in and the thought record. People can add their own. */
export const FEELINGS = ['Calm', 'Content', 'Hopeful', 'Tired', 'Anxious', 'Sad', 'Angry', 'Overwhelmed', 'Lonely', 'Ashamed', 'Numb']

export interface JournalPrompt {
  id: string
  title: string
  starter: string
  tag: string
}

export const JOURNAL_PROMPTS: JournalPrompt[] = [
  {
    id: 'today',
    title: 'What stayed with me today',
    starter: 'One thing that stayed with me today:\n\nHow I felt about it:\n\nWhat I would like to remember:\n',
    tag: 'reflection',
  },
  {
    id: 'small-step',
    title: 'One small step',
    starter:
      'Something that used to matter to me, or that I used to enjoy:\n\nA version of it small enough for a bad day:\n\nWhen and where I will do it:\n\nHow I felt before:\n\nHow I felt after:\n',
    tag: 'small steps',
  },
  {
    id: 'problem',
    title: 'Working through a problem',
    starter:
      'The problem, in one sentence:\n\nEvery option I can think of:\n\nGood and hard things about the best two:\n\nThe one I will try:\n\nMy first small step, and when:\n',
    tag: 'problem solving',
  },
  {
    id: 'plan',
    title: 'My plan for harder days',
    starter:
      'My early signs:\n\nWhat has helped before:\n\nWhat tends to make it worse:\n\nWho I can contact:\n\nWhen I will get more help:\n',
    tag: 'my plan',
  },
]
