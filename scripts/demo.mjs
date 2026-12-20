import {spawn} from "node:child_process";
const env={...process.env,FIRSTEARN_DEMO:"1",NEXT_PUBLIC_GIGS_MOCK:"0"};
const start=(...args)=>spawn(process.execPath,args,{env,stdio:"inherit"});
const next="node_modules/next/dist/bin/next";
if(process.argv.includes("--build")) start(next,"build").on("exit",code=>process.exit(code??1));
else {
 const api=start("scripts/mock.mjs");
 const web=start(next,"start","--hostname",process.env.DEMO_HOST||"127.0.0.1","--port",process.env.PORT||"3100");
 const stop=()=>{api.kill();web.kill()};
 for(const child of [api,web])child.once("exit",code=>{process.exitCode=code??1;stop()});
 process.on("SIGTERM",stop);
 process.on("SIGINT",stop);
}
