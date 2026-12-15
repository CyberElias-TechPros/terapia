/**
 * Lessons and the lists the exercises use.
 *
 * CLINICAL REVIEW: every lesson below is a DRAFT written from standard, widely taught CBT
 * self-help material. None has been reviewed by a qualified clinician yet. The PRD
 * (docs/02-terapia-prd.md §10) requires a named reviewer for everything published. When a
 * clinician has reviewed a lesson, set its `review` to { status: 'approved', reviewer: 'Name,
 * qualification', date: 'YYYY-MM-DD' }. The site must not be set live (see src/lib/site.ts)
 * while any lesson is still a draft.
 *
 * Writing rules: plain words, short sentences, examples from everyday Nigerian life, no
 * diagnosis, no promise of results, no pressure.
 *
 * SCRIPTURE: Terapia is Christian and faith-based. Each lesson pairs its CBT skill with one
 * passage. The words are the King James Version (public domain), copied from a Bible text,
 * never typed from memory. `reflect` says what the passage says and how it sits beside the
 * skill. It invites; it never tells a reader what they must feel or believe, never treats
 * distress as a lack of faith, and never promises an outcome. The pairing is part of the
 * draft: the clinician reviews it with the lesson, and someone the owner trusts to teach
 * the Bible checks that each passage is read in its context.
 */

/** The Bible translation every passage is quoted from. */
export const SCRIPTURE_VERSION = { name: 'King James Version', short: 'KJV' }

export interface Scripture {
  /** Book, chapter and verse, for example "Romans 12:2". */
  ref: string
  /** The exact words of the translation named in SCRIPTURE_VERSION. */
  text: string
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
      ref: 'Romans 12:2',
      text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind, that ye may prove what is that good, and acceptable, and perfect, will of God.',
      reflect: 'Paul writes that change comes through the renewing of the mind. CBT works at the same place: the way we think. As you learn these skills, you may find they sit naturally beside what Scripture already says about your thoughts.',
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
      ref: 'Proverbs 4:23',
      text: 'Keep thy heart with all diligence; for out of it are the issues of life.',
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
      ref: 'Psalm 139:23',
      text: 'Search me, O God, and know my heart: try me, and know my thoughts:',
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
      ref: '1 Kings 19:14',
      text: 'And he said, I have been very jealous for the LORD God of hosts: because the children of Israel have forsaken thy covenant, thrown down thine altars, and slain thy prophets with the sword; and I, even I only, am left; and they seek my life, to take it away.',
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
      ref: 'Philippians 4:8',
      text: 'Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.',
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
      ref: 'Lamentations 3:21-23',
      text: 'This I recall to my mind, therefore have I hope. It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.',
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
      ref: 'Ecclesiastes 11:4',
      text: 'He that observeth the wind shall not sow; and he that regardeth the clouds shall not reap.',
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
    tryNext: { label: 'Write a small step in your journal', href: '/journal?prompt=small-step' },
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
      ref: 'James 1:5',
      text: 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.',
      reflect: 'James says that God gives wisdom generously and “upbraideth not”, which means without finding fault with the one who asks. Working through a problem one step at a time goes well with asking for wisdom. Needing help with a problem is not a failing.',
    },
    check: [
      {
        question: 'When listing options, what should you do at first?',
        options: ['Write only the sensible ones', 'Write everything, and judge later', 'Pick the first one that comes to mind'],
        answer: 1,
        explain: 'Judging too early shuts out ideas. Sorting comes in the next step.',
      },
    ],
    tryNext: { label: 'Work through a problem in your journal', href: '/journal?prompt=problem' },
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
        text: 'Keep the plan somewhere you will find it. Your journal here is one place. A note on your phone or a piece of paper works just as well.',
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
      ref: 'Psalm 46:1',
      text: 'God is our refuge and strength, a very present help in trouble.',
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
    tryNext: { label: 'Write your plan in the journal', href: '/journal?prompt=plan' },
    review: DRAFT,
  },
]

export const lessonBySlug = (slug: string) => LESSONS.find((l) => l.slug === slug)

export const ALL_REVIEWED = LESSONS.every((l) => l.review.status === 'approved')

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
