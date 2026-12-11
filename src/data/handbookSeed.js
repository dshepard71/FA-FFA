export const DEFAULT_HANDBOOK_SECTIONS = [
  {
    id: 'overview',
    order: 1,
    title: 'Overview & Officer Qualifications',
    body: `Organization
The Fryeburg Academy FFA Officers are overseen by the Agricultural Science teachers at Fryeburg Academy, and also work with other FFA chapters across Maine.

Qualifications
To participate in the Fryeburg Academy FFA Chapter Officer program, officer candidates must meet all of the following eligibility requirements:
• Have and maintain a C average or better in all classes.
• Have and maintain a clean discipline and attendance record.
• Have a signed, completed application on file with the chapter advisor, including the Officer Contract.
• Have a signed, completed chapter Code of Ethics on file with the chapter advisors.
• Be a member in good standing for the current school year.
• Review the Chapter Officer Handbook.
• Go through the chapter selection process.`,
  },
  {
    id: 'responsibilities',
    order: 2,
    title: 'Officer Responsibilities & Attendance Policy',
    body: `General Duties Expected of All Officers
• A genuine desire to be part of a leadership team and willingness to accept responsibility.
• A sincere desire to work with all chapter members in meeting their leadership, personal, and chapter goals.
• A commitment to lead by example.
• Knowledge and understanding of the chapter, state, and national FFA constitutions, bylaws, and programs.
• A working knowledge of parliamentary procedure and the ability to memorize official ceremonies.

All Fryeburg Academy FFA Officers Are Expected To:
• Attend Fryeburg Academy FFA Officer Training Day(s).
• Attend and participate in a minimum of 80% of all FFA meetings, Community Service Activities, and Fundraisers.

Absence Policy
If an officer cannot attend an event due to a school-sponsored activity, illness, or other circumstance, notify the advisor/agricultural teacher as soon as possible.
• Up to 3 absences are allowed for work or personal commitments.
• 4 or more absences result in a conversation with the officer, parents, and an administrator that may lead to disciplinary action.
• 8 or more absences may lead to removal from office.`,
  },
  {
    id: 'code-of-conduct',
    order: 3,
    title: 'Officer Code of Conduct & Discipline Guidelines',
    body: `It is both a privilege and a responsibility to be elected an officer of the Fryeburg Academy FFA Chapter.

All Officers Are Expected To:
1. Observe both the FFA Code of Ethics and the Fryeburg Academy Student Handbook.
2. Strictly forego any use of alcohol, tobacco, vape products, drugs, and profanity on school property or at FFA events.
3. Maintain a professional relationship at all times with other officers, teachers, and administrators.
4. Maintain high academic achievement by carrying a minimum C average at all times.
5. Follow instructions given by FFA advisors and school faculty.
6. Be willing to make the Fryeburg Academy FFA chapter a priority for the year.
7. Be punctual, prepared, and complete assigned officer tasks by deadlines.
8. Avoid places or activities that raise questions as to moral character, and follow accepted standards of etiquette in public.
9. Accept suggestions, feedback, and criticism in a mature way.
10. Treat ALL FFA members equally, convey and command respect, and serve with a cooperative team attitude.

Discipline Guidelines
Officers placed on behavior contracts for offenses (not abiding by Code of Ethics/Conduct, unexcused absences, school discipline referrals, or 1 quarter with one or more F’s / two or more D’s) are allowed two chances to improve, with a third offense resulting in removal from the team.

Offenses Resulting in Immediate Removal:
• Use and/or possession of alcohol, drugs, tobacco, or vape products.
• Stealing or possession of stolen goods.
• Use and/or possession of weapons, fighting, or severe defiance of school staff.

The officer and parent/guardian have the right to request a hearing before a panel consisting of an administrator, advisors, the officer’s counselor, and one other teacher.`,
  },
  {
    id: 'code-of-ethics',
    order: 4,
    title: 'FFA Code of Ethics',
    body: `Adopted at the 25th National FFA Convention (1952) and revised at the 68th National FFA Convention (1995).

As an FFA member, I pledge to:
1. Develop my potential for premier leadership, personal growth, and career success.
2. Make a positive difference in the lives of others.
3. Dress neatly and appropriately for the occasion.
4. Respect the rights of others and their property.
5. Be courteous, honest, and fair with others.
6. Communicate in an appropriate, purposeful, and positive manner.
7. Demonstrate good sportsmanship by being modest in winning and generous in defeat.
8. Make myself aware of FFA programs and activities and be an active participant.
9. Conduct and value a supervised agricultural experience program.
10. Strive to establish and enhance my skills through agricultural education in order to enter a successful career.
11. Appreciate and promote diversity in our organization.`,
  },
  {
    id: 'meeting-planning',
    order: 5,
    title: 'Monthly Chapter Meeting Planning Timeline',
    body: `To be completed digitally before every chapter meeting by the presiding officer(s):

• 3 weeks before meeting: Start planning document with at least the Theme, Description, Icebreaker, and Main Activity.
• 2 weeks before meeting: Finalize all details—items to purchase, snack list, copies needed, and give Daily Announcement to Advisor.
• 1 week before meeting: Lead the officer team through a run-through of the main activity (and icebreaker if needed).`,
  },
];

export const OPENING_CEREMONY_LINES = [
  { role: 'President', text: 'The ______ (meeting room, banquet hall, etc.) will come to order. We are now holding a meeting of the Fryeburg Academy FFA Chapter. Mr./Madam Vice President, are all officers at their stations?' },
  { role: 'Vice President', text: 'I shall call the roll of officers, determine if they are at their stations, and report back to you, Mr./Madam President.' },
  { role: 'Vice President', text: 'The Sentinel.' },
  { role: 'Sentinel', text: 'Stationed by the door.' },
  { role: 'Vice President', text: 'Your duties there?' },
  { role: 'Sentinel', text: 'Through this door pass many friends of the FFA. It is my duty to see that the door is open to our friends at all times and that they are welcome. I care for the meeting room and paraphernalia. I strive to keep the room comfortable and assist the president in maintaining order.' },
  { role: 'Vice President', text: 'The Reporter.' },
  { role: 'Reporter', text: 'The reporter is stationed by the flag.' },
  { role: 'Vice President', text: 'Why by the flag?' },
  { role: 'Reporter', text: 'As the flag covers the United States of America, so I strive to inform the people in order that every man, woman, and child may know that the FFA is a national organization that reaches from the state of Alaska to the Virgin Islands and from the state of Maine to Hawaii.' },
  { role: 'Vice President', text: 'The Treasurer.' },
  { role: 'Treasurer', text: 'Stationed at the emblem of Washington.' },
  { role: 'Vice President', text: 'Your duties there?' },
  { role: 'Treasurer', text: 'I keep a record of receipts and disbursements just as Washington kept his farm accounts—carefully and accurately. I encourage thrift among the members and strive to build up our financial standing through savings and investments. George Washington was better able to serve his country because he was financially independent.' },
  { role: 'Vice President', text: 'The Secretary.' },
  { role: 'Secretary', text: 'Stationed by the ear of corn.' },
  { role: 'Vice President', text: 'Your duties there?' },
  { role: 'Secretary', text: 'I keep an accurate record of all meetings and correspond with other secretaries wherever corn is grown and FFA members meet.' },
  { role: 'Vice President', text: 'The Advisor.' },
  { role: 'Advisor', text: 'Here by the owl.' },
  { role: 'Vice President', text: 'Why stationed by the owl?' },
  { role: 'Advisor', text: 'The owl is a time-honored emblem of knowledge and wisdom. Being older than the rest of you, I am asked to advise you from time to time, as the need arises. I hope that my advice will always be based on true knowledge and ripened with wisdom. Mr./Madam Vice President, why do you keep a plow at your station?' },
  { role: 'Vice President', text: 'The plow is the symbol of labor and tillage of the soil. Without labor, neither knowledge nor wisdom can accomplish much. My duties require me to assist at all times in directing the work of our organization. I preside over meetings in the absence of our president, whose place is beneath the rising sun.' },
  { role: 'Advisor', text: 'Why is the president so stationed?' },
  { role: 'Vice President', text: 'The rising sun is the token of a new era in agriculture. If we will follow the leadership of our president, we shall be led out of the darkness of selfishness and into the glorious sunlight of brotherhood and cooperation. Mr./Madam President, all officers are at their stations.' },
  { role: 'President', text: '(Faces the Vice President) Thank you, Mr./Madam Vice President. (1 tap of gavel to seat officers) The secretary will call the roll of members.' },
  { role: 'Secretary', text: 'There are ______ members and guests present, Mr./Madam President.' },
  { role: 'President', text: 'Thank you. FFA members, why are we here? (3 taps of gavel to stand)' },
  { role: 'All Members', text: 'To practice brotherhood, honor agricultural opportunities and responsibilities, and develop those qualities of leadership which an FFA member should possess.' },
  { role: 'President', text: 'May we accomplish our purposes. I now declare this meeting of the Fryeburg Academy FFA Chapter duly open for the transaction of business, or attention to any matters which may properly be presented. (1 tap of gavel seats the group)' },
];

export const CLOSING_CEREMONY_LINES = [
  { role: 'President', text: 'Mr./Madam Secretary, do you have a record of any further business which should now be transacted?' },
  { role: 'Secretary', text: 'Mr./Madam President, I have none.' },
  { role: 'President', text: 'Does any member know of any new or unfinished business which should properly come before this meeting?' },
  { role: 'President', text: 'We are about to adjourn this meeting of the Fryeburg Academy FFA Chapter. As we mingle with others, let us be diligent in labor, just in our dealings, courteous to everyone, and, above all, honest and fair in the game of life. Fellow members and guests, join me in a salute to our flag. (3 taps of gavel to stand)' },
  { role: 'All Members', text: 'I pledge allegiance to the Flag of the United States of America, and to the Republic for which it stands, one Nation under God, indivisible, with liberty and justice for all.' },
  { role: 'President', text: 'I now declare this meeting adjourned! (1 tap of gavel)' },
];
