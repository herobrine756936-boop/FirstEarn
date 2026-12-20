export type Tone = "marigold" | "persimmon" | "peacock" | "lilac" | "mint";

export type GigCategory = "Web" | "Design" | "Forms" | "Social" | "Content";

export type Gig = {
  id: string;
  title: string;
  company: string;
  monogram: string;
  companyKind: string;
  tone: Tone;
  pay: number;
  match: number;
  skills: string[];
  category: GigCategory;
  duration: string;
  due: string;
  firstEarner: boolean;
  blurb: string;
};

export const toneSurface: Record<Tone, string> = {
  marigold: "bg-marigold text-ink",
  persimmon: "bg-persimmon text-paper",
  peacock: "bg-peacock text-paper",
  lilac: "bg-lilac text-ink",
  mint: "bg-mint text-ink",
};

export const gigs: Gig[] = [
  {
    id: "kettle-landing",
    title: "Fix a mobile landing page",
    company: "Kettle & Co.",
    monogram: "K&",
    companyKind: "Chai café · Hyderabad",
    tone: "persimmon",
    pay: 500,
    match: 100,
    skills: ["HTML", "CSS", "Responsive"],
    category: "Web",
    duration: "3–4 hrs",
    due: "Due Tue, 22 Dec",
    firstEarner: true,
    blurb:
      "The menu page breaks on small phones. Tidy the layout, fix the overlapping header and make the order button easy to tap.",
  },
  {
    id: "tarang-poster",
    title: "Design a campus festival poster",
    company: "Tarang ’27",
    monogram: "T",
    companyKind: "Cultural fest · Pune",
    tone: "lilac",
    pay: 350,
    match: 64,
    skills: ["Poster design", "Typography"],
    category: "Design",
    duration: "2 hrs",
    due: "Due Fri, 25 Dec",
    firstEarner: true,
    blurb:
      "An A3 poster and an Instagram story for the three-day fest. Line-up, dates and sponsor strip are ready to drop in.",
  },
  {
    id: "hostelhop-form",
    title: "Build an event registration form",
    company: "Hostel Hop",
    monogram: "HH",
    companyKind: "Student travel club · Bengaluru",
    tone: "peacock",
    pay: 750,
    match: 88,
    skills: ["HTML", "CSS", "Forms"],
    category: "Forms",
    duration: "5 hrs",
    due: "Due Mon, 28 Dec",
    firstEarner: false,
    blurb:
      "A clean sign-up form for the January Hampi trip, with room choice, an emergency contact and a friendly success screen.",
  },
  {
    id: "bunk-social",
    title: "Create social media graphics",
    company: "Bunk Studio",
    monogram: "B",
    companyKind: "Thrift label · Delhi",
    tone: "mint",
    pay: 400,
    match: 58,
    skills: ["Canva", "Brand kit"],
    category: "Social",
    duration: "3 hrs",
    due: "Due Thu, 24 Dec",
    firstEarner: true,
    blurb:
      "Six square posts for the winter drop, using the label's existing colours and product photos.",
  },
  {
    id: "notewala-contact",
    title: "Debug a contact form that won't send",
    company: "Notewala",
    monogram: "N",
    companyKind: "Notes marketplace · Chennai",
    tone: "marigold",
    pay: 600,
    match: 72,
    skills: ["JavaScript", "HTML"],
    category: "Web",
    duration: "2–3 hrs",
    due: "Due Wed, 23 Dec",
    firstEarner: false,
    blurb:
      "The send button does nothing on Safari. Find the cause, fix it and add a clear message when a field is missing.",
  },
  {
    id: "dabba-copy",
    title: "Write 12 product descriptions",
    company: "Dabba Drop",
    monogram: "DD",
    companyKind: "Tiffin service · Mumbai",
    tone: "persimmon",
    pay: 300,
    match: 46,
    skills: ["Copywriting", "English"],
    category: "Content",
    duration: "2 hrs",
    due: "Due Sat, 26 Dec",
    firstEarner: true,
    blurb:
      "Short, warm descriptions for a weekly tiffin menu. Two lines each, no clichés about ghar ka khana.",
  },
];

export const landingGigIds = ["kettle-landing", "tarang-poster", "hostelhop-form", "bunk-social"];

export const categories: Array<"All" | GigCategory> = [
  "All",
  "Web",
  "Design",
  "Forms",
  "Social",
  "Content",
];

export const formatRupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
