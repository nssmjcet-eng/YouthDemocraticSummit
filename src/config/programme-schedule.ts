export interface ProgrammeSessionItem {
  time: string;
  title: string;
  highlight?: string;
  paragraphs: string[];
  quote?: string;
}

export interface PortfolioRole {
  number: string;
  title: string;
  paragraphs: string[];
}

export interface DeliberationArea {
  title: string;
  description: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export const NDA_PORTFOLIOS: PortfolioRole[] = [
  {
    number: '1',
    title: 'Prime Minister',
    paragraphs: [
      "The Prime Minister shall lead the simulated Union Government, coordinate Cabinet responsibilities, represent the government's overall policy direction and respond to matters concerning national governance and collective ministerial responsibilities.",
    ],
  },
  {
    number: '2',
    title: 'Minister of Education',
    paragraphs: [
      'The Minister of Education shall address matters concerning educational policies, institutional development, accessibility, academic reforms, examinations, educational technology and student welfare.',
    ],
  },
  {
    number: '3',
    title: 'Minister of Defence',
    paragraphs: [
      'The Minister of Defence shall address matters concerning national defence, military modernisation, defence expenditure, indigenous defence development and relevant national security policies.',
    ],
  },
  {
    number: '4',
    title: 'Minister of Finance',
    paragraphs: [
      'The Minister of Finance shall oversee matters concerning economic policy, taxation, government expenditure, public finance, fiscal management and the financial implications of proposed legislation.',
    ],
  },
  {
    number: '5',
    title: 'Minister of Home Affairs',
    paragraphs: [
      "The Minister of Home Affairs shall address matters concerning internal security, law and order within the Union Government's jurisdiction, cybersecurity coordination, disaster management and relevant administrative responsibilities.",
    ],
  },
  {
    number: '6',
    title: 'Minister of Health and Family Welfare',
    paragraphs: [
      'The Minister of Health and Family Welfare shall address matters concerning public healthcare, healthcare accessibility, disease prevention, medical infrastructure, public health programmes and healthcare affordability.',
    ],
  },
  {
    number: '7',
    title: 'Minister of Environment, Forest and Climate Change',
    paragraphs: [
      'The Minister of Environment, Forest and Climate Change shall address matters concerning environmental protection, pollution control, climate change, forest conservation, sustainable development and environmental implications of governmental policies.',
    ],
  },
  {
    number: '8',
    title: 'Minister of External Affairs',
    paragraphs: [
      "The Minister of External Affairs shall address matters concerning foreign policy, international relations, diplomatic engagement, international cooperation and India's interests within the global community.",
    ],
  },
  {
    number: '9',
    title: 'Minister of Electronics and Information Technology',
    paragraphs: [
      'The Minister of Electronics and Information Technology shall address matters concerning artificial intelligence, digital governance, technological development, data protection, cybersecurity policy, digital infrastructure and technological innovation.',
      'The minister shall hold primary responsibility for introducing and defending the proposed artificial intelligence legislation during the summit.',
    ],
  },
  {
    number: '10',
    title: 'Minister of Parliamentary Affairs — Government Chief Whip',
    paragraphs: [
      "The Minister of Parliamentary Affairs shall coordinate the government's legislative business, parliamentary communication, participation of ruling alliance members and the smooth functioning of government-related parliamentary activities.",
      'For the purposes of YDS, the Minister of Parliamentary Affairs shall additionally act as the Government Chief Whip. The minister shall communicate the government’s parliamentary position, coordinate member attendance, manage speaking allocations in consultation with the Chair and ensure the participation of ruling alliance members during important legislative proceedings and voting. There shall be no separate Government Chief Whip position within the NDA alliance.',
    ],
  },
];

export const INDIA_PORTFOLIOS: PortfolioRole[] = [
  {
    number: '1',
    title: 'Leader of Opposition',
    paragraphs: [
      "The Leader of Opposition shall lead the parliamentary opposition, coordinate its legislative strategy, scrutinise government policies and represent the opposition's collective position during important parliamentary proceedings.",
      'The Leader of Opposition shall promote governmental accountability through constructive questioning, informed criticism and alternative policy recommendations.',
    ],
  },
  {
    number: '2',
    title: 'Deputy Leader of Opposition',
    paragraphs: [
      'The Deputy Leader of Opposition shall assist the Leader of Opposition in coordinating parliamentary activities, legislative research, policy discussions and opposition participation. The Deputy Leader shall undertake relevant leadership responsibilities whenever required.',
    ],
  },
  {
    number: '3',
    title: 'Chief Whip',
    paragraphs: [
      "The Chief Whip shall coordinate the parliamentary activities of opposition members, maintain communication regarding the alliance's legislative position, supervise attendance and facilitate participation during parliamentary debates and voting. The Chief Whip shall coordinate the responsibilities of the two assisting Whips.",
    ],
  },
  {
    number: '4',
    title: 'Whip I',
    paragraphs: [
      'Whip I shall assist the Chief Whip in coordinating assigned opposition members, communicating parliamentary instructions, managing participation and ensuring preparedness for scheduled parliamentary business.',
    ],
  },
  {
    number: '5',
    title: 'Whip II',
    paragraphs: [
      'Whip II shall assist the Chief Whip in coordinating the remaining assigned opposition members, maintaining communication and facilitating participation during legislative discussions, amendments and voting.',
      'All whips shall operate within the authority of the respective presiding Chair and shall not intimidate members, obstruct parliamentary proceedings or interfere with the independent authority of the Speaker or Chairman.',
    ],
  },
];

export const DAY_01_SESSIONS: ProgrammeSessionItem[] = [
  {
    time: '09:00 AM – 09:20 AM IST',
    title: 'Registration & Parliamentary Assembly',
    paragraphs: [
      'All participating Members of Parliament shall report to the designated venue and complete their registration and verification formalities.',
      'Participants shall receive their parliamentary credentials, assigned political affiliations, constituency details and relevant instructions. The parliamentary Secretariat and organising committee shall assist members with seating arrangements, documentation and preliminary preparations for the summit.',
    ],
  },
  {
    time: '09:20 AM – 09:35 AM IST',
    title: 'Welcome & Introductory Address',
    paragraphs: [
      'The organising committee shall formally welcome all participating parliamentarians and introduce the vision, objectives and educational significance of the Youth Democratic Summit.',
      'Members shall be briefed about the complete three-day parliamentary programme, constitutional responsibilities, democratic values and the importance of constructive parliamentary dialogue. This session shall serve as an introductory briefing rather than the official inauguration ceremony, which shall take place on Day Two.',
    ],
  },
  {
    time: '09:35 AM – 10:00 AM IST',
    title: 'Parliamentary Orientation & Rules of Procedure',
    paragraphs: [
      'The Executive Board shall conduct a comprehensive orientation explaining the structure, powers and functioning of the Parliament of India.',
      'Participants shall be introduced to the respective responsibilities of the Lok Sabha and Rajya Sabha, the authority of the Speaker and Chairman, the functions of the ruling government and opposition, parliamentary terminology and legislative procedures. The orientation shall explain Question Hour, Zero Hour, Laying of Papers, parliamentary motions, Points of Order, legislative readings, amendments and voting procedures.',
      'Members shall also be briefed regarding parliamentary etiquette, appropriate methods of addressing the Chair and mandatory compliance with the official YDS Code of Conduct.',
    ],
  },
  {
    time: '10:00 AM – 10:40 AM IST',
    title: 'Alliance Consultations & Portfolio Allocation',
    highlight: 'Portfolio Allocation',
    paragraphs: [
      'The political composition of the simulated Parliament shall be predetermined by the Youth Democratic Summit organising committee. The National Democratic Alliance (NDA) shall constitute the ruling government, while the Indian National Developmental Inclusive Alliance (INDIA) shall constitute the parliamentary opposition. There shall be no election, majority contest or government formation exercise to determine which alliance shall govern.',
      'Both alliances shall conduct internal consultations to select their respective parliamentary representatives and leadership positions. All leadership appointments shall be confirmed in consultation with the Executive Board and organising committee, constituting educational adaptations of Indian parliamentary practices.',
    ],
  },
  {
    time: '10:40 AM – 10:55 AM IST',
    title: 'Official Parliamentary Documentation',
    paragraphs: [
      'Following the allocation of parliamentary portfolios, the organising committee shall collect and verify the names, photographs, political affiliations, constituencies and designated portfolios of the selected representatives.',
      'The verified information shall subsequently be published on the official Youth Democratic Summit website under the respective government, opposition and parliamentary member sections. All appointments shall be clearly identified as simulated parliamentary positions and shall not be represented as actual governmental appointments.',
    ],
  },
  {
    time: '10:55 AM – 11:35 AM IST',
    title: 'Parliamentary Oath-Taking Ceremony',
    highlight: 'Oath-Taking Ceremony',
    paragraphs: [
      'All participating Members of Parliament shall undertake a formal oath or affirmation inspired by Article 99 and the Third Schedule of the Constitution of India. Members shall affirm their commitment to the Constitution of India, the sovereignty and integrity of the nation, democratic principles and the faithful discharge of their parliamentary responsibilities.',
      'Participants shall subsequently sign the simulated Roll of Members maintained by the parliamentary Secretariat. The ceremony shall symbolically mark their formal induction into the simulated Parliament.',
    ],
    quote:
      '“I, [Name], having been elected (or nominated) a member of the Council of States (or the House of the People), do swear in the name of God / solemnly affirm that I will bear true faith and allegiance to the Constitution of India as by law established, that I will uphold the sovereignty and integrity of India and that I will faithfully discharge the duty upon which I am about to enter.”',
  },
  {
    time: '11:35 AM – 11:50 AM IST',
    title: 'Distribution of Parliamentary Documents & Research Materials',
    highlight: 'Laying of Papers — Organiser-Provided Materials',
    paragraphs: [
      'The Youth Democratic Summit organising committee shall distribute the necessary parliamentary documents, ministerial briefing materials, legislative resources and procedural guidelines. All documents required for the Laying of Papers sessions in both the Lok Sabha and Rajya Sabha shall be exclusively prepared, authorised and provided by the YDS organising committee.',
      'In the actual Parliament of India, official ministerial documents are prepared through the respective ministries, departments and authorised governmental institutions. Since the Youth Democratic Summit is an educational simulation and participating members do not have access to the administrative machinery of actual government ministries, the organising committee prepares appropriate simulated ministerial documents to ensure factual consistency, fairness among participants, uniformity of parliamentary materials and procedural authenticity.',
      'Participants shall not be required to prepare, design, draft, print or independently arrange documents for the Laying of Papers. Their responsibility shall be to thoroughly read, understand and study the documents provided by the organising committee before formally presenting and submitting them during their respective parliamentary proceedings. All simulated documents carry the designation: “YOUTH DEMOCRATIC SUMMIT — EDUCATIONAL PARLIAMENTARY SIMULATION DOCUMENT.”',
      'Members shall additionally be directed towards the official NDA and INDIA political briefing paragraphs available on the existing Parties page to understand governmental performance, historical governance records, ministerial responsibilities, policy achievements, shortcomings and electoral commitments.',
    ],
  },
  {
    time: '11:50 AM – 12:00 PM IST',
    title: 'Parliamentary Notices & Final Briefing',
    paragraphs: [
      'Members shall be briefed regarding the submission of parliamentary questions, notices for Zero Hour, proposed legislative amendments and other relevant parliamentary communications.',
      "The Executive Board shall explain the approved legislative agenda, parliamentary expectations and preparations required for the following day's Lok Sabha proceedings. The first day shall conclude with the successful completion of parliamentary orientation, portfolio allocation, official documentation and the oath-taking ceremony.",
    ],
  },
];

export const DAY_02_MORNING_SESSIONS: ProgrammeSessionItem[] = [
  {
    time: '09:00 AM – 09:15 AM IST',
    title: 'Assembly of Members of Parliament',
    paragraphs: [
      'Members of the Lok Sabha shall assemble in their designated parliamentary seats according to their political affiliations and assigned constituencies. The NDA ruling alliance shall occupy the treasury benches, while the INDIA opposition alliance shall occupy the designated opposition benches.',
      'The parliamentary Secretariat shall record attendance and distribute the List of Business, List of Questions and necessary legislative documents.',
    ],
  },
  {
    time: '09:15 AM – 09:30 AM IST',
    title: 'Arrival of the Honourable Speaker',
    paragraphs: [
      'The arrival of the Honourable Speaker shall be formally announced by the parliamentary Secretariat. All members shall rise as a mark of respect and resume their seats upon the direction of the Speaker.',
      'The Speaker shall call the House to order, ensure the applicable quorum and announce the scheduled parliamentary business. Members shall address the Chair as “Honourable Speaker” or “Adhyaksh Mahodaya,” as appropriate.',
    ],
  },
  {
    time: '09:30 AM – 10:30 AM IST',
    title: 'Question Hour — Prashna Kaal',
    highlight: 'Question Hour',
    paragraphs: [
      'Question Hour shall constitute the first substantive parliamentary business of the Lok Sabha, following the established parliamentary convention of the House. Members shall raise questions concerning government policies, administrative performance, ministerial responsibilities, electoral commitments, developmental initiatives, implementation challenges and matters of public importance.',
      'Members of the INDIA alliance shall be encouraged to scrutinise the performance of the NDA government using the verified political briefing available on the Parties page, while NDA members may also raise admissible questions. The concerned Cabinet Ministers shall provide appropriate responses relating to their respective ministries.',
      'Starred Questions shall receive oral answers, with supplementary questions permitted at the discretion of the Speaker. Unstarred Questions shall receive written answers through the parliamentary Secretariat, wherever applicable. All questions and responses shall be addressed through the Honourable Speaker to promote governmental transparency and ministerial accountability.',
    ],
  },
  {
    time: '10:30 AM – 10:35 AM IST',
    title: 'Laying of Papers on the Table of the House',
    highlight: 'Laying of Papers',
    paragraphs: [
      'The YDS organising committee shall provide all documents required for the Laying of Papers in the Lok Sabha, including simulated ministerial reports, government policy statements, administrative assessments and relevant legislative background materials. Because participants perform simulated ministerial roles without access to official Union ministry staff, the organising committee prepares these documents to guarantee factual consistency and fairness.',
      'Upon recognition by the Honourable Speaker, the concerned minister shall rise, formally read the title and briefly state the purpose of the assigned document before submitting it to the parliamentary Secretariat. The entire report need not be read aloud, and no participant is required to independently prepare documents for this session.',
    ],
    quote:
      '“Honourable Speaker, I rise to lay on the Table of the House a copy of the designated ministerial report for the information and consideration of the Honourable Members.”',
  },
  {
    time: '10:35 AM – 10:55 AM IST',
    title: 'Zero Hour — Shunya Kaal',
    highlight: 'Zero Hour',
    paragraphs: [
      'Following Question Hour and the Laying of Papers, the Lok Sabha shall proceed to Zero Hour. Members shall be permitted to raise urgent matters of public importance, administrative concerns, policy implementation challenges and matters requiring the attention of the government.',
      'Unlike Question Hour, Zero Hour primarily provides members with an opportunity to bring urgent public concerns before the House, and an immediate ministerial response may not necessarily be required. Members shall be recognised by the Honourable Speaker before making their interventions, and all statements shall remain concise, relevant, factual and consistent with the official YDS Code of Conduct.',
    ],
  },
  {
    time: '10:55 AM – 11:00 AM IST',
    title: 'Temporary Adjournment of the House',
    paragraphs: [
      'The Honourable Speaker shall formally adjourn the Lok Sabha until 12:00 PM to facilitate the official inauguration ceremony. The organising committee shall coordinate the arrival and reception of the Chief Guest and invited dignitaries. The inauguration shall remain separate from the formal legislative business of the House.',
    ],
  },
];

export const INAUGURATION_SESSIONS: ProgrammeSessionItem[] = [
  {
    time: '11:00 AM – 11:10 AM IST',
    title: 'Arrival & Reception of the Chief Guest',
    paragraphs: [
      'The Chief Guest and invited dignitaries shall be formally received by designated representatives of the organising committee and escorted to the parliamentary venue.',
    ],
  },
  {
    time: '11:10 AM – 11:15 AM IST',
    title: 'Ceremonial Ribbon Cutting',
    paragraphs: [
      'The Chief Guest, accompanied by the designated institutional authorities and organising representatives, shall perform the ceremonial ribbon-cutting, marking the official inauguration of the Youth Democratic Summit.',
    ],
  },
  {
    time: '11:15 AM – 11:20 AM IST',
    title: 'Invitation of Dignitaries to the Dais',
    paragraphs: [
      'The Master of Ceremonies shall formally introduce the Chief Guest and invited dignitaries and request them to occupy their designated positions on the dais.',
    ],
  },
  {
    time: '11:20 AM – 11:25 AM IST',
    title: 'Welcome Address',
    paragraphs: [
      'The designated organising representative shall deliver the formal welcome address, acknowledging the presence of the Chief Guest, institutional authorities, faculty members and participating parliamentarians.',
    ],
  },
  {
    time: '11:25 AM – 11:30 AM IST',
    title: 'Introduction to the Youth Democratic Summit',
    paragraphs: [
      'The organising committee shall present the vision, purpose and significance of the summit, highlighting its commitment to constitutional awareness, parliamentary education, leadership and responsible citizenship.',
    ],
  },
  {
    time: '11:30 AM – 11:40 AM IST',
    title: 'Address by Institutional Authorities',
    paragraphs: [
      'Designated institutional authorities and faculty representatives shall address the gathering and share their perspectives regarding democratic education, youth leadership and civic participation.',
    ],
  },
  {
    time: '11:40 AM – 11:50 AM IST',
    title: 'Inaugural Address by the Chief Guest',
    paragraphs: [
      'The Chief Guest shall deliver the inaugural address, sharing insights concerning democracy, leadership, constitutional responsibilities, public service and the contribution of young individuals towards nation-building.',
    ],
  },
  {
    time: '11:50 AM – 11:55 AM IST',
    title: 'Felicitation of Dignitaries',
    paragraphs: [
      'The organising committee shall formally felicitate the Chief Guest and invited dignitaries with appropriate mementos and tokens of appreciation.',
    ],
  },
  {
    time: '11:55 AM – 12:00 PM IST',
    title: 'Vote of Thanks & Official Photograph',
    paragraphs: [
      'The inaugural ceremony shall conclude with a formal vote of thanks and an official commemorative photograph involving the dignitaries and designated representatives. The organising committee shall subsequently facilitate the resumption of parliamentary proceedings.',
    ],
  },
];

export const AI_BILL_DELIBERATION_AREAS: DeliberationArea[] = [
  {
    title: 'Government Surveillance and Facial Recognition',
    description:
      'Whether government agencies should be permitted to deploy AI-powered facial recognition and surveillance technologies for national security and public safety, and what judicial safeguards and privacy protections should apply.',
  },
  {
    title: 'Emergency Government Powers',
    description:
      'Whether the Union Government should be authorised to temporarily restrict or suspend high-risk AI systems during defined national security emergencies, and whether such powers require independent or judicial oversight.',
  },
  {
    title: 'Digital Sovereignty and Data Localisation',
    description:
      "Whether sensitive categories of Indian citizens' data should be stored and processed within India, considering national security, privacy, operational expenses and international economic implications.",
  },
  {
    title: 'Employment Protection and Automation',
    description:
      'Whether large companies replacing significant numbers of workers through artificial intelligence should be required to provide retraining, compensation or contribute towards workforce transition programmes.',
  },
  {
    title: 'AI Licensing and Regulatory Approval',
    description:
      'Whether high-risk AI developers should obtain mandatory regulatory approval before deploying certain systems, considering public safety, innovation, administrative delays and startup competitiveness.',
  },
  {
    title: 'AI-Generated Content and Freedom of Expression',
    description:
      'Whether stricter rules concerning deepfakes, synthetic media and AI-generated political misinformation could improve public safety while potentially affecting legitimate expression, journalism and satire.',
  },
  {
    title: 'Central Authority and State Autonomy',
    description:
      'Whether the Union Government should hold primary regulatory authority over artificial intelligence or whether States should receive additional powers concerning implementation and oversight.',
  },
  {
    title: 'Artificial Intelligence in Education',
    description:
      'Whether AI-based academic tools should be regulated through mandatory institutional safeguards, considering accessibility, academic integrity, student privacy and educational innovation.',
  },
  {
    title: 'Corporate Accountability and Legal Liability',
    description:
      'Whether AI developers, deploying organisations or individual users should bear responsibility for harm caused by automated systems, and what legal remedies and penalties should apply.',
  },
  {
    title: 'Independent Oversight and Constitutional Safeguards',
    description:
      'Whether the proposed AI regulatory authority should function directly under the Union Government or operate as an independent statutory body with parliamentary and judicial oversight.',
  },
];

export const DAY_02_AFTERNOON_SESSIONS: ProgrammeSessionItem[] = [
  {
    time: '12:00 PM – 12:10 PM IST',
    title: 'Reassembly of the House',
    paragraphs: [
      'The Honourable Speaker shall reconvene the Lok Sabha following the conclusion of the official inauguration. Members shall resume their designated seats, and the Speaker shall call the House to order. The remaining legislative business shall be formally announced.',
    ],
  },
  {
    time: '12:10 PM – 12:25 PM IST',
    title: 'Government Policy Statement',
    paragraphs: [
      "The Prime Minister or the concerned Cabinet Minister shall present the government's policy objectives and the legislative priorities relevant to the proposed Bill, where included in the approved List of Business. The statement shall explain the purpose of the proposed legislation, the challenges it seeks to address and the government's intended policy direction.",
    ],
  },
  {
    time: '12:25 PM – 12:40 PM IST',
    title: 'First Reading — Introduction of the Bill',
    highlight: 'Legislative Readings',
    paragraphs: [
      'The Minister of Electronics and Information Technology shall formally seek leave of the House to introduce the Artificial Intelligence Regulation, National Security and Digital Sovereignty Bill, 2026. Where permission is granted, the Bill shall be formally introduced and recorded by the parliamentary Secretariat. The First Reading shall primarily concern the introduction of the legislation and shall not constitute its main substantive debate.',
    ],
  },
  {
    time: '12:40 PM – 01:15 PM IST',
    title: 'Second Reading — General Discussion',
    paragraphs: [
      'The concerned minister shall move the appropriate motion for consideration of the Bill. Members belonging to both alliances shall deliberate upon the general principles, objectives, advantages, shortcomings and constitutional implications of the proposed legislation, examining privacy rights, national security, employment protection, federalism, governmental authority and technological innovation.',
      'Any motion for committee referral shall be handled in accordance with the applicable simulation procedures. Considering the limited duration of YDS, the House may proceed directly to detailed consideration where the appropriate motion is adopted.',
    ],
  },
  {
    time: '01:15 PM – 02:00 PM IST',
    title: 'Lunch Adjournment',
    paragraphs: [
      'The Honourable Speaker shall temporarily adjourn the House for lunch and refreshments. Members may utilise this interval for legislative research, internal alliance consultations, preparation of amendments and coordination with their respective parliamentary leadership.',
    ],
  },
  {
    time: '02:00 PM – 02:40 PM IST',
    title: 'Second Reading — Clause-by-Clause Consideration',
    paragraphs: [
      'The House shall examine the individual clauses and provisions of the proposed Bill. Members shall be permitted to raise concerns regarding specific provisions and propose admissible amendments, with admissibility determined by the Honourable Speaker in accordance with the Rules of Procedure.',
      "The concerned minister shall respond to legislative concerns and explain the government's position, focusing on practical consequences, constitutional implications and administrative feasibility.",
    ],
  },
  {
    time: '02:40 PM – 03:10 PM IST',
    title: 'Consideration & Voting on Amendments',
    highlight: 'Amendments & Voting',
    paragraphs: [
      'Admissible amendments shall be considered alongside their respective clauses. Members proposing amendments shall explain the necessity and purpose of the proposed changes. The House shall vote upon each admissible amendment and the relevant clauses according to the approved parliamentary procedure, and all accepted amendments shall be incorporated into the final legislative text.',
    ],
  },
  {
    time: '03:10 PM – 03:30 PM IST',
    title: 'Third Reading — Final Legislative Debate',
    paragraphs: [
      'Following the completion of clause-by-clause consideration, the concerned minister shall move the motion that the Bill be passed. Members shall present their concluding arguments regarding whether the legislation should be accepted or rejected in its final form without reopening every previously considered provision.',
    ],
  },
  {
    time: '03:30 PM – 03:45 PM IST',
    title: 'Final Voting & Declaration of Legislative Outcome',
    paragraphs: [
      'The Honourable Speaker shall put the motion for passing the Bill before the House. Voting shall be conducted through a voice vote or electronic division, as appropriate. The Government Chief Whip, Opposition Chief Whip and assisting Whips shall coordinate their respective members, and the Speaker shall formally declare whether the Bill has been passed or rejected.',
    ],
  },
  {
    time: '03:45 PM – 03:55 PM IST',
    title: 'Transmission of the Bill to Rajya Sabha',
    paragraphs: [
      'If the Bill is passed by the Lok Sabha, the parliamentary Secretariat shall prepare its final legislative text (incorporating adopted amendments) and accompanying parliamentary communication for transmission to the Rajya Sabha. The Rajya Sabha shall consider the same Bill rather than introduce an unrelated legislative agenda.',
      'If the Bill is rejected, it shall not be falsely represented as having passed the Lok Sabha. The Executive Board may authorise an alternative review exercise concerning the same draft Bill, clearly distinguished from its formal parliamentary transmission.',
    ],
  },
  {
    time: '03:55 PM – 04:00 PM IST',
    title: 'Adjournment of the Lok Sabha',
    paragraphs: [
      'The Honourable Speaker shall deliver concluding remarks and formally adjourn the House. The parliamentary Secretariat shall preserve the records of proceedings, legislative discussions, amendments and voting outcomes.',
    ],
  },
];

export const DAY_03_SESSIONS: ProgrammeSessionItem[] = [
  {
    time: '09:00 AM – 09:15 AM IST',
    title: 'Assembly of Members of Parliament',
    paragraphs: [
      'Members of the Rajya Sabha shall assemble in their designated parliamentary seats. The Secretariat shall record attendance and distribute the List of Business, List of Questions and relevant legislative documents. Members shall represent their assigned political affiliations and respective States or Union Territories.',
    ],
  },
  {
    time: '09:15 AM – 09:25 AM IST',
    title: 'Arrival of the Honourable Chairman',
    paragraphs: [
      'The arrival of the Honourable Chairman shall be formally announced by the parliamentary Secretariat. All members shall rise as a mark of respect and resume their seats upon instruction. The Chairman shall call the House to order, ensure the applicable quorum and announce the scheduled parliamentary business. Members shall address the Chair as “Honourable Chairman” or “Sabhaapati Mahodaya,” as appropriate.',
    ],
  },
  {
    time: '09:25 AM – 09:30 AM IST',
    title: 'Preliminary Business & Laying of Papers',
    highlight: 'Laying of Papers — Upper House Set',
    paragraphs: [
      'The YDS organising committee shall exclusively prepare and provide all documents required for the Laying of Papers in the Rajya Sabha. A separate set of parliamentary documents shall be prepared for this House—including federal policy assessments, State-level implementation reports, legislative impact assessments, ministerial statements and constitutional considerations—without merely duplicating those presented in the Lok Sabha.',
      'Upon recognition by the Honourable Chairman, the concerned member shall formally read the title and briefly state the purpose of the document before laying it on the Table of the House. Participants are not required to independently prepare, manufacture, design or print any parliamentary papers.',
    ],
  },
  {
    time: '09:30 AM – 10:00 AM IST',
    title: 'Zero Hour — Shunya Kaal',
    highlight: 'Zero Hour (Before Question Hour)',
    paragraphs: [
      'Unlike the Lok Sabha, the Rajya Sabha shall conduct Zero Hour before Question Hour, following its established parliamentary convention. Members shall raise urgent matters of public importance, concerns affecting their respective States, regional developmental challenges and issues requiring national attention, emphasising federal representation and constructive parliamentary dialogue.',
    ],
  },
  {
    time: '10:00 AM – 11:00 AM IST',
    title: 'Question Hour — Prashna Kaal',
    highlight: 'Question Hour',
    paragraphs: [
      'Members shall raise admitted parliamentary questions concerning government policies, ministerial responsibilities, administrative performance and matters of public importance, including the impact of Union Government policies upon different States and regions.',
      'The concerned Cabinet Ministers or authorised government representatives shall provide appropriate responses through the Chair, with Starred Questions receiving oral answers and Unstarred Questions receiving written responses wherever applicable.',
    ],
  },
  {
    time: '11:00 AM – 11:15 AM IST',
    title: 'Temporary Adjournment & Refreshment Break',
    paragraphs: [
      'The Honourable Chairman shall temporarily adjourn the House for refreshments and legislative preparation. Members may utilise this interval to examine the legislative text, prepare amendments and consult their respective parliamentary leadership.',
    ],
  },
  {
    time: '11:15 AM – 11:25 AM IST',
    title: 'Receipt & Laying of the Lok Sabha Bill',
    paragraphs: [
      "Subject to its passage by the Lok Sabha, the parliamentary Secretariat shall formally acknowledge receipt of the Artificial Intelligence Regulation, National Security and Digital Sovereignty Bill, 2026. The Bill, together with the amendments adopted by the Lok Sabha, shall be placed before the Rajya Sabha. The Rajya Sabha shall independently examine the same legislation rather than merely endorse the decisions of the Lok Sabha.",
    ],
  },
  {
    time: '11:25 AM – 12:00 PM IST',
    title: 'Second Reading — General Legislative Discussion',
    paragraphs: [
      'The concerned minister shall move the appropriate motion for consideration of the Bill. Members shall critically examine its general principles, constitutional implications, national security objectives, economic impact and administrative feasibility, with particular attention to the interests of States, regional implementation challenges, federal autonomy and the distribution of regulatory responsibilities between the Union and State governments.',
    ],
  },
  {
    time: '12:00 PM – 12:30 PM IST',
    title: 'Second Reading — Clause-by-Clause Consideration & Amendments',
    paragraphs: [
      'Members shall examine the individual provisions of the Bill in detail and consider whether the provisions adopted by the Lok Sabha require modification, additional constitutional safeguards or alternative regulatory arrangements. Admissible amendments shall be considered and voted upon under the authority of the Honourable Chairman.',
    ],
  },
  {
    time: '12:30 PM – 12:45 PM IST',
    title: 'Third Reading — Final Legislative Debate',
    paragraphs: [
      'The concerned minister shall move the motion that the Bill be passed. Members shall present their concluding arguments concerning the acceptance or rejection of the legislation in its final form without reopening previously completed stages of consideration.',
    ],
  },
  {
    time: '12:45 PM – 01:00 PM IST',
    title: 'Final Voting & Legislative Decision',
    paragraphs: [
      'The Honourable Chairman shall put the motion before the House. Voting shall take place through a voice vote or electronic division, as appropriate, and the Chairman shall formally declare whether the Bill has been passed without amendments, passed with amendments or rejected.',
    ],
  },
  {
    time: '01:00 PM – 01:15 PM IST',
    title: 'Final Bicameral Legislative Outcome',
    highlight: 'Bicameral Outcome',
    paragraphs: [
      'The Executive Board and parliamentary Secretariat shall review the legislative decisions of both Houses. If both Houses pass the Ordinary Bill in identical form, the Bill shall be deemed to have completed its parliamentary passage within the simulation and shall be eligible for simulated Presidential consideration. If the Rajya Sabha passes the Bill with amendments, the amended Bill shall be returned to the Lok Sabha for further consideration.',
      'Where the two Houses disagree, the Bill shall remain unresolved unless the necessary constitutional procedure is completed. A joint sitting shall not be conducted automatically; any simulated joint sitting requires separate authorisation. Furthermore, the Bill shall not be declared an Act merely because it has been passed by both Houses—the constitutional requirement of Presidential assent must be acknowledged.',
    ],
  },
  {
    time: '01:15 PM – 02:00 PM IST',
    title: 'Lunch Break & Final Evaluation',
    paragraphs: [
      'The House shall conclude its scheduled legislative proceedings, and participants shall be provided a lunch break. During this period, the designated judges, Executive Board and organising committee shall consolidate their evaluations based on parliamentary knowledge, research, policy understanding, quality of arguments, legislative contributions, leadership, communication, diplomacy, procedural accuracy and adherence to the Code of Conduct.',
    ],
  },
];

export const VALEDICTORY_SESSIONS: ProgrammeSessionItem[] = [
  {
    time: '02:00 PM – 02:15 PM IST',
    title: 'Arrival & Reception of Dignitaries',
    paragraphs: [
      'Invited dignitaries and institutional authorities shall be formally welcomed and escorted to the designated valedictory venue.',
    ],
  },
  {
    time: '02:15 PM – 02:25 PM IST',
    title: 'Presentation of the Summit Report',
    paragraphs: [
      'The organising committee shall present a comprehensive report summarising the three-day parliamentary programme, participation, legislative deliberations, adopted amendments, parliamentary outcomes and educational achievements of the summit.',
    ],
  },
  {
    time: '02:25 PM – 02:40 PM IST',
    title: 'Reflections by the Executive Board',
    paragraphs: [
      'The Executive Board shall address the gathering and provide constructive observations regarding parliamentary conduct, procedural understanding, legislative participation and the overall performance of members.',
    ],
  },
  {
    time: '02:40 PM – 03:00 PM IST',
    title: 'Valedictory Addresses',
    paragraphs: [
      'Invited dignitaries and institutional authorities shall address the participants, highlighting the importance of constitutional awareness, youth leadership, democratic values and responsible citizenship.',
    ],
  },
  {
    time: '03:00 PM – 03:35 PM IST',
    title: 'Announcement of Results & Award Distribution',
    highlight: 'Valedictory & Awards',
    paragraphs: [
      'The official results of the Youth Democratic Summit shall be announced, and awards, certificates and mementos shall be presented to deserving participants in accordance with the established evaluation criteria. Final decisions concerning results, awards, recognitions and participant eligibility rest exclusively with the designated judges and the YDS organising committee.',
    ],
  },
  {
    time: '03:35 PM – 03:45 PM IST',
    title: 'Formal Vote of Thanks',
    paragraphs: [
      'The organising committee shall express its gratitude to the institutional authorities, invited dignitaries, faculty members, Executive Board, judges, volunteers, participants and all individuals who contributed to the successful execution of the summit.',
    ],
  },
  {
    time: '03:45 PM – 03:55 PM IST',
    title: 'Official Group Photograph',
    paragraphs: [
      'Participants, dignitaries, Executive Board members and organising representatives shall assemble for the official commemorative group photograph.',
    ],
  },
  {
    time: '03:55 PM – 04:00 PM IST',
    title: 'National Anthem & Formal Conclusion',
    paragraphs: [
      'The gathering shall rise for the National Anthem of India, after which the Youth Democratic Summit shall be declared formally concluded.',
    ],
  },
];

export const PARLIAMENTARY_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Question Hour',
    definition:
      'The scheduled hour during which Members of Parliament ask questions of Cabinet Ministers regarding government policies, administration, and public accountability.',
  },
  {
    term: 'Zero Hour',
    definition:
      'An Indian parliamentary convention allowing members to raise urgent matters of public importance without prior formal notice for an immediate ministerial reply. Conducted after Question Hour in Lok Sabha and before Question Hour in Rajya Sabha.',
  },
  {
    term: 'Laying of Papers',
    definition:
      'The formal procedure whereby ministers or authorised members place official reports, statements, or assessments on the Table of the House. In YDS, all such papers are prepared and provided by the organising committee.',
  },
  {
    term: 'Quorum',
    definition:
      'The minimum number of members required to be physically present for the House to transact valid parliamentary business (one-tenth of total membership under Article 100(3) of the Constitution of India).',
  },
  {
    term: 'Point of Order',
    definition:
      'A procedural intervention raised by a member to draw the Chair’s attention to an alleged breach of the Rules of Procedure or constitutional norms.',
  },
  {
    term: 'Whip',
    definition:
      'An official party or alliance functionary responsible for coordinating member attendance, discipline, and voting participation in accordance with the Chair’s authority.',
  },
  {
    term: 'Starred Questions',
    definition:
      'Parliamentary questions marked for oral answers on the floor of the House, allowing supplementary questions at the Chair’s discretion.',
  },
  {
    term: 'Unstarred Questions',
    definition:
      'Parliamentary questions that receive written answers laid on the Table or circulated through the Secretariat without oral supplementary questioning.',
  },
  {
    term: 'First Reading',
    definition:
      'The formal introduction stage of a Bill, where the responsible minister seeks leave of the House to introduce the legislation.',
  },
  {
    term: 'Second Reading',
    definition:
      'The substantive stage comprising a general discussion of the Bill’s principles followed by clause-by-clause consideration and voting on admissible amendments.',
  },
  {
    term: 'Third Reading',
    definition:
      'The final stage of legislative debate on whether the Bill as amended should be passed or rejected as a whole.',
  },
  {
    term: 'Amendment',
    definition:
      'A formal proposal to modify, omit, or add specific text to a clause of a Bill under consideration, subject to admissibility by the Chair.',
  },
  {
    term: 'Voice Vote',
    definition:
      'A rapid voting method where the Chair calls for “Ayes” and “Noes” orally and announces the apparent sense of the House.',
  },
  {
    term: 'Division',
    definition:
      'A formal recorded vote (conducted electronically via Sansad Live) where every eligible MP’s Aye, No, or Abstention is individually counted.',
  },
  {
    term: 'Adjournment',
    definition:
      'The formal suspension of a sitting of the House by the Presiding Officer for a specified interval or until the next scheduled sitting.',
  },
  {
    term: 'Presidential Assent',
    definition:
      'The constitutional requirement under Article 111 of the Constitution of India whereby a Bill passed by both Houses becomes an Act only after receiving the assent of the President.',
  },
];

export const MANDATORY_PROGRAMME_DISCLAIMER =
  'The Youth Democratic Summit is an educational parliamentary simulation inspired by the Constitution of India and established parliamentary procedures. Session durations, alliance leadership arrangements and selected procedural requirements have been adapted for educational purposes. All simulated ministerial papers are prepared and provided by the YDS organising committee. The proposed legislation is exclusively intended for educational deliberation and does not represent an official Bill introduced in the Parliament of India. The programme is subject to modification by the organising committee.';
