import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.hourly("limpiar rate limits viejos", { minuteUTC: 0 }, internal.rateLimit.cleanup, {});
export default crons;
