import Link from "next/link";
export default function Home() {
  return <main className="mx-auto max-w-2xl p-8"><h1 className="text-3xl font-semibold">FirstEarn</h1><p className="my-4">Beginner gigs, reusable skill checks and simulated payments.</p><Link className="underline" href="/login">Sign in</Link></main>;
}
