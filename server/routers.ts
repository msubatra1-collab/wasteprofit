import { COOKIE_NAME } from "@shared/const";
import { contactInputSchema, calculateEstimate, predictionInputSchema } from "@shared/waste";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { listPredictions, saveContact, savePrediction } from "./db";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  waste: router({
    history: publicProcedure.query(async () => {
      try { return await listPredictions(); }
      catch { throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Prediction history is temporarily unavailable. Check database setup and migrations." }); }
    }),
    predict: publicProcedure.input(predictionInputSchema).mutation(async ({ input }) => {
      const estimate = calculateEstimate(input);
      const row = { id: nanoid(12), ...input, ...estimate };
      try { await savePrediction(row); return row; }
            catch (error) { console.error("DB ERROR:", error); throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "The estimate was calculated, but database storage is unavailable. It remains visible in this session only." }); }
  }),
    contact: publicProcedure.input(contactInputSchema).mutation(async ({ input }) => {
      try { return await saveContact({ id: nanoid(12), ...input }); }
      catch { throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Your message could not be stored. Please retry later." }); }
    }),
  }),
});
export type AppRouter = typeof appRouter;
