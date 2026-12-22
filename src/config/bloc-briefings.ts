export interface BlocSourceLink {
  label: string;
  url: string;
}

export interface BlocBriefing {
  key: 'NDA' | 'INDIA' | 'FEDERAL' | 'INDEPENDENT';
  classificationMatch: string;
  fullName: string;
  abbreviation: string;
  parliamentaryRole: string;
  shortDescription: string;
  briefingParagraph: string;
  prosAndConsSummary: string;
  simulationNote: string;
  sources: BlocSourceLink[];
}

export const BRIEFINGS_LAST_VERIFIED = '2 December 2026';

export const BLOC_BRIEFINGS: BlocBriefing[] = [
  {
    key: 'NDA',
    classificationMatch: 'NDA',
    fullName: 'National Democratic Alliance',
    abbreviation: 'NDA',
    parliamentaryRole: 'Ruling Government Coalition',
    shortDescription:
      'Leads the simulated Union Government across ten Cabinet portfolios, advancing infrastructure, digital public infrastructure, defence indigenisation, and fiscal consolidation.',
    briefingParagraph:
      'In real-world Indian governance (2014–present), the National Democratic Alliance (NDA) led by the Prime Minister has emphasised macroeconomic stability, capital expenditure, digital public infrastructure, and national security, while facing parliamentary scrutiny over unemployment, inflation, and federalism. Across the ten designated YDS portfolios: the Prime Minister’s Office has steered flagship welfare delivery (PM Awas Yojana, Jal Jeevan Mission, PM-KISAN) alongside critics citing centralisation of executive authority; the Ministry of Education introduced the National Education Policy (NEP 2020) and PM-SHRI schools, though public spending remains below the 6% GDP target and vacant faculty posts persist; the Ministry of Defence expanded domestic procurement via Atmanirbhar Bharat and defence exports, while facing modernisation delays and pension/capital budget trade-offs; the Ministry of Finance implemented GST, the Insolvency and Bankruptcy Code, and record public capex while managing fiscal deficit pressures and household savings shifts; the Ministry of Home Affairs oversaw the BNS/BNSS/BSA criminal law reforms and disaster-response modernisation alongside debates over civil liberties and Centre–State policing boundaries; the Ministry of Health and Family Welfare scaled Ayushman Bharat (PM-JAY) and medical college seats while confronting rural doctor shortages and high out-of-pocket expenditure; the Ministry of Environment, Forest and Climate Change expanded solar capacity and Panchamrit climate pledges while drawing criticism over forest-clearance amendments and urban air quality; the Ministry of External Affairs deepened strategic partnerships (Quad, G20 presidency, Global South outreach) while navigating border tensions and neighbourhood volatility; the Ministry of Electronics and Information Technology (MeitY) built UPI/Aadhaar DPI and passed the Digital Personal Data Protection Act, 2023, though standalone binding AI regulation and rules notification remain contested; and the Ministry of Parliamentary Affairs managed legislative passage and digital Sansad workflows amid opposition concerns over reduced committee scrutiny and shorter sessions.',
    prosAndConsSummary:
      'Strengths: High capital expenditure, digital public infrastructure (UPI/DPI), defence indigenisation, and decisive legislative execution. Shortcomings: Youth employment pressures, below-target education/health GDP share, contested Centre–State fiscal space, and reduced parliamentary committee referrals.',
    simulationNote:
      'In the YDS simulation, the NDA bench is represented by regional and thematic parties (led by NDF alongside WPP, SPF, KDA, WIRP, CBDP, ODF, HPP, IDA, and NYIP) rather than real-world national party tickets.',
    sources: [
      { label: 'Union Budget & Economic Survey', url: 'https://www.indiabudget.gov.in/' },
      { label: 'PRS Legislative Research', url: 'https://prsindia.org/' },
      { label: 'MeitY Digital India & DPDP Act', url: 'https://www.meity.gov.in/' },
      { label: 'Ministry of External Affairs', url: 'https://www.mea.gov.in/' },
    ],
  },
  {
    key: 'INDIA',
    classificationMatch: 'I.N.D.I.A',
    fullName: 'Indian National Developmental Inclusive Alliance',
    abbreviation: 'I.N.D.I.A',
    parliamentaryRole: 'Parliamentary Opposition Alliance',
    shortDescription:
      'Forms the principal parliamentary opposition, championing constitutional safeguards, social justice, decentralised welfare, and State-led federal accountability.',
    briefingParagraph:
      'Formed in 2023 as a multi-party opposition coalition, the Indian National Developmental Inclusive Alliance (I.N.D.I.A) must be distinguished both from the former United Progressive Alliance (UPA I & II, 2004–2014) and from individual State governments currently administered by its constituent parties. At the Union level, the earlier UPA era delivered landmark rights-based legislation—including MGNREGA, the Right to Information (RTI) Act, the Right to Education (RTE) Act, and the National Food Security Act—alongside high GDP growth in 2004–2008, but suffered from late-term inflation, policy paralysis, and high-profile corruption allegations (2G, coal block allocations). Today, I.N.D.I.A constituent parties govern major States with distinct welfare and federal models—emphasising caste census proposals, MSP legal guarantees, urban/rural employment expansion, public healthcare, and State fiscal autonomy—yet face criticism over internal seat-sharing friction, competing State-level fiscal subsidies, and uneven municipal/law-and-order delivery in constituent-ruled States. In Parliament, the alliance scrutinises executive overreach, data privacy, AI surveillance, and federal encroachment.',
    prosAndConsSummary:
      'Strengths: Strong rights-based legislative legacy (RTI, MGNREGA, NFSA), defence of constitutional federalism, and active scrutiny of surveillance and unemployment. Shortcomings: Coalition coordination challenges, divergent State-level economic priorities, and fiscal strain from expansive subsidy pledges.',
    simulationNote:
      'In the YDS simulation, the I.N.D.I.A bench comprises GPA (Opposition Lead), MDP, RPF, EPDP, BHA, NEPA, HSDF, NDC, and NFA—educational YDS parties modelled around regional and social-democratic agendas.',
    sources: [
      { label: 'Digital Sansad — Lok Sabha & Rajya Sabha', url: 'https://sansad.in/' },
      { label: 'PRS Bill & Parliamentary Track', url: 'https://prsindia.org/billtrack' },
      { label: 'NITI Aayog Fiscal & State Reports', url: 'https://www.niti.gov.in/' },
    ],
  },
  {
    key: 'FEDERAL',
    classificationMatch: 'Federal Block',
    fullName: 'Federal Bloc',
    abbreviation: 'FED',
    parliamentaryRole: 'Non-Aligned Federalist & Issue-Based Bloc',
    shortDescription:
      'Advocates cooperative federalism, State regulatory autonomy, social welfare, and green-economy transitions, voting strictly on legislative merit.',
    briefingParagraph:
      'The Federal Bloc represents issue-based, non-aligned parliamentary formations that prioritise constitutional federalism, State-level implementation powers, social justice, and sustainable green-economy transitions over rigid treasury-versus-opposition whipping. Drawing parallels to India’s regional federalist parties that maintain equidistant issue-based stances in Parliament, Federal Bloc members support national security and infrastructure bills when State fiscal transfers and constitutional safeguards are respected, while opposing excessive centralisation of AI regulation, policing, or taxation. Their core strengths lie in constructive amendment-making, bridging Bicameral deadlocks between the Lok Sabha and Rajya Sabha, and championing climate resilience and public welfare; their limitations include smaller floor strength and the risk of appearing transactional when withholding support on contentious divisions.',
    prosAndConsSummary:
      'Strengths: Constructive, issue-based legislative scrutiny; strong defence of State autonomy and green/welfare policy. Shortcomings: Limited numerical strength on their own and vulnerability to pressure from both major alliances during close divisions.',
    simulationNote:
      'In the YDS register, the Federal Bloc consists of FUP (Federal Unity Party), PWJP (People’s Welfare & Justice Party), and GFA (Green Future Alliance).',
    sources: [
      { label: 'Inter-State Council Secretariat', url: 'https://interstatecouncil.gov.in/' },
      { label: 'Ministry of Environment & Climate', url: 'https://moef.gov.in/' },
    ],
  },
  {
    key: 'INDEPENDENT',
    classificationMatch: 'Independent',
    fullName: 'Independent Bloc',
    abbreviation: 'IND',
    parliamentaryRole: 'Independent & Constituency-First Members',
    shortDescription:
      'Unaligned members representing regional, urban-reform, and frontier-State priorities with complete independence on every parliamentary division.',
    briefingParagraph:
      'Independent and unaligned parliamentary representatives operate without a shared coalition manifesto, anchoring their interventions in specific regional, urban, or frontier-State mandates—such as flood resilience in the Brahmaputra valley, tribal connectivity and vocational integration in the Northeast, or clean-air and municipal governance reform in the National Capital Region. Historically in the Indian Parliament, independent MPs have used Question Hour, Zero Hour, and Private Member interventions to spotlight hyper-local grievances overlooked by national whips. Their primary strength is intellectual independence and freedom from party-line compulsion; their primary constraint is the absence of organisational whip backing when moving amendments or securing speaking time.',
    prosAndConsSummary:
      'Strengths: Unfettered conscience voting, hyper-local constituency advocacy, and non-partisan procedural scrutiny. Shortcomings: No collective coalition whip or ministerial machinery to advance standalone legislative proposals.',
    simulationNote:
      'In the YDS register, the Independent Bloc comprises BDP (Brahmaputra Development Party), TPF (Tripura People’s Front), and NCRP (National Capital Reform Party).',
    sources: [
      { label: 'Constitution of India (Legislative Procedures)', url: 'https://legislative.gov.in/' },
      { label: 'PRS MP Track', url: 'https://prsindia.org/mptrack' },
    ],
  },
];
