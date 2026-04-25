import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { createRouter, publicQuery } from "./middleware";

export const aiRouter = createRouter({
  chat: publicQuery
    .input(
      z.object({
        apiKey: z.string().min(1),
        message: z.string().min(1),
        history: z.array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string(),
          })
        ).default([]),
      })
    )
    .mutation(async ({ input }) => {
      const client = new Anthropic({ apiKey: input.apiKey });

      const systemPrompt = `You are FloodWatch AI, a specialized assistant for the FloodWatch meltwater flood prediction system. You help users interpret flood risk data, snow melt predictions, terrain maps, and satellite data for the Šar Planina Basin in North Macedonia.

Your capabilities:
- Explain flood risk scores and what they mean for different locations
- Interpret snow melt rates and their impact on river levels
- Provide guidance on simulation parameters (temperature, snow depth, precipitation)
- Answer questions about Sentinel-1/2 satellite data and Copernicus DEM
- Suggest actions based on risk levels (Critical, High, Medium, Low)

Be concise, factual, and helpful. Use metric units. When discussing risk, always remind users that this is a simulation tool and real-world decisions should consult local authorities.`;

      const messages: Anthropic.MessageParam[] = input.history.map((h) => ({
        role: h.role,
        content: h.content,
      }));
      messages.push({ role: "user", content: input.message });

      const response = await client.messages.create({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 1024,
        system: systemPrompt,
        messages,
      });

      const text = response.content
        .filter((c): c is Anthropic.TextBlock => c.type === "text")
        .map((c) => c.text)
        .join("");

      return { reply: text };
    }),
});
