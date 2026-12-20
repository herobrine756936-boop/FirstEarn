import "server-only"
import type { Gig, Match, Proof, Question, Skill } from "@/lib/gigs"

const questions = [
  { id: "q1", skill: "html", prompt: "Which element creates a hyperlink?", options: ["<a>", "<p>", "<div>"] },
  { id: "q2", skill: "css", prompt: "Which layout uses flex items?", options: ["display:block", "display:flex", "display:none"] },
  { id: "q3", skill: "javascript", prompt: "Which method creates a transformed array?", options: ["push", "map", "pop"] },
] as const satisfies Question[]

export { questions }

const tips: Record<Skill, string> = {
  html: "Practice linking two HTML pages using an href attribute.",
  css: "Build a flexible navigation row and test how items wrap on small screens.",
  javascript: "Practice transforming an array of prices into a new array of labels.",
}

export function feedback(gaps: Skill[]): string {
  return gaps.length ? gaps.map(skill => tips[skill]).join(" ")
    : "You passed all three demo questions. Try building a responsive page."
}

type Answers = Record<typeof questions[number]["id"], number>

export function grade(answers: Answers): Proof {
  const key: Answers = { q1: 0, q2: 1, q3: 1 }
  const passed: Skill[] = []
  const gaps: Skill[] = []
  for (const { id, skill } of questions) {
    const group = answers[id] === key[id] ? passed : gaps
    group.push(skill)
  }
  return { passed, gaps, feedback: feedback(gaps) }
}

export function matchGig(gig: Gig, proof: Proof | null, firstEligible: boolean): Match {
  const missing = gig.skills.filter(skill => !proof?.passed.some(passed => passed === skill))
  const total = gig.skills.length
  const percent = Math.round(100 * (total - missing.length) / total)
  const blockers = []
  if (gig.status !== "open") blockers.push(`This gig is ${gig.status}.`)
  if (gig.firstOnly && !firstEligible) blockers.push("Only students without a paid gig qualify.")
  if (missing.length) blockers.push(`${proof ? "Retry" : "Take"} the skill check for ${missing.join(", ")}.`)
  return {
    gigId: gig.id, percent, missing, eligible: blockers.length === 0,
    reason: blockers.join(" ") || "All required skills passed and this gig is open.",
  }
}
