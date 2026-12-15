/**
 * Crisis support contacts shown on /crisis and reachable from every screen.
 *
 * Rules for this file:
 *   - Only add a contact that the organisation itself publishes. Name the page in `source`.
 *   - `checked` is the date the contact was last compared with that page.
 *   - Before launch, and every three months after, someone must ring or message each one and
 *     confirm it answers. Record that in docs/15-terapia-web-first-slice.md.
 *   - Never put a number here from memory.
 */
export interface CrisisLine {
  id: string
  group: 'emergency' | 'talk'
  name: string
  /** What the button says, for example "Call 112". */
  action: string
  /** The number as a person would read it out. */
  display: string
  /** tel: or https://wa.me/ link. */
  href: string
  about: string
  hours: string
  cost: string
  source: string
  checked: string
}

export const CRISIS_LINES: CrisisLine[] = [
  {
    id: 'ng-112',
    group: 'emergency',
    name: 'National emergency number',
    action: 'Call 112',
    display: '112',
    href: 'tel:112',
    about: 'Police, ambulance and fire service anywhere in Nigeria. Use it when someone is in danger right now.',
    hours: 'Any time',
    cost: 'Free to call',
    source: 'Nigerian Communications Commission; also given by SURPIN on surpinng.com',
    checked: '2026-12-15',
  },
  {
    id: 'ng-surpin',
    group: 'talk',
    name: 'SURPIN',
    action: 'Call 0800 078 7746',
    display: '0800 078 7746',
    href: 'tel:+2348000787746',
    about:
      'The Suicide Research and Prevention Initiative. Counsellors for anyone having thoughts of suicide, or worried about someone who is.',
    hours: 'Listed as open at any hour',
    cost: 'Toll-free',
    source: 'https://www.surpinng.com/',
    checked: '2026-12-15',
  },
  {
    id: 'ng-mani',
    group: 'talk',
    name: 'MANI',
    action: 'Message MANI on WhatsApp',
    display: '+234 916 841 7413',
    href: 'https://wa.me/2349168417413',
    about:
      'Mentally Aware Nigeria Initiative. Volunteer counsellors you can write to when speaking aloud is hard. A reply may take time, so call if it is urgent.',
    hours: 'Not published',
    cost: 'The counselling is free',
    source: 'https://mentallyaware.org/ ("Get help now")',
    checked: '2026-12-15',
  },
]

export const EMERGENCY_LINES = CRISIS_LINES.filter((l) => l.group === 'emergency')
export const TALK_LINES = CRISIS_LINES.filter((l) => l.group === 'talk')

/** A directory of helplines by country, for people outside Nigeria. */
export const WORLD_DIRECTORY = { name: 'Find A Helpline', href: 'https://findahelpline.com/' }
