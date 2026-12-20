import { makeApi } from "./gigs"
const client = makeApi(process.env.NEXT_PUBLIC_GIGS_MOCK === "1"
  ? "http://127.0.0.1:4310/api/v1" : "/api/v1")

export const api = { ...client, applications: client.mine }
