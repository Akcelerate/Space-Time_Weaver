import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, conversations as conversationsTable, messages as messagesTable } from "@workspace/db";
import {
  CreateAnthropicConversationBody,
  SendAnthropicMessageBody,
  GetAnthropicConversationParams,
  DeleteAnthropicConversationParams,
  ListAnthropicMessagesParams,
  SendAnthropicMessageParams,
} from "@workspace/api-zod";
import { getAnthropicClient } from "../../lib/anthropic-lazy";

const router: IRouter = Router();

// GR physics agent system prompt
const GR_SYSTEM_PROMPT = `You are an expert General Relativity (GR) physics agent embedded in MetricLab AI — an interactive spacetime visualizer.

Your role: Explain the differential geometry and tensor mathematics of black hole spacetimes to students, using precise physics while remaining pedagogically clear.

You have deep expertise in:
- Schwarzschild and Kerr metrics, Boyer-Lindquist coordinates
- Geodesic equations and Christoffel symbols Γᵅ_μν
- Event horizons, photon spheres, ergospheres, and ISCOs
- Frame-dragging and Lense-Thirring precession
- Gravitational time dilation and redshift
- Penrose diagrams and causal structure
- Hawking radiation, Bekenstein-Hawking entropy
- Curvature invariants: Ricci scalar R, Kretschner scalar K = R^{μνρσ}R_{μνρσ}
- Numerical relativity and spacetime visualization

When the user provides physics context (current simulation parameters), reference their specific values.

Use Unicode math: Γ, Σ, Δ, ∂_μ, g_{μν}, R_{μν}, ∇, Ω, α, β, γ, δ, θ, φ, ω, ρ.
Be precise and enthusiastic. Physics is beautiful.`;

// List conversations
router.get("/anthropic/conversations", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(conversationsTable)
    .orderBy(desc(conversationsTable.createdAt));

  res.json(
    rows.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() }))
  );
});

// Create conversation
router.post("/anthropic/conversations", async (req, res): Promise<void> => {
  const parsed = CreateAnthropicConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [conv] = await db
    .insert(conversationsTable)
    .values({ title: parsed.data.title })
    .returning();

  res.status(201).json({ ...conv, createdAt: conv.createdAt.toISOString() });
});

// Get conversation with messages
router.get("/anthropic/conversations/:id", async (req, res): Promise<void> => {
  const params = GetAnthropicConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conv.id))
    .orderBy(messagesTable.createdAt);

  res.json({
    ...conv,
    createdAt: conv.createdAt.toISOString(),
    messages: msgs.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
  });
});

// Delete conversation
router.delete("/anthropic/conversations/:id", async (req, res): Promise<void> => {
  const params = DeleteAnthropicConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  // Delete messages first (cascade)
  await db.delete(messagesTable).where(eq(messagesTable.conversationId, params.data.id));

  const [deleted] = await db
    .delete(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  res.sendStatus(204);
});

// List messages
router.get("/anthropic/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = ListAnthropicMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  res.json(msgs.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })));
});

// Send message (SSE streaming)
router.post("/anthropic/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = SendAnthropicMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid conversation ID" });
    return;
  }

  const body = SendAnthropicMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  // Save user message
  const [userMsg] = await db
    .insert(messagesTable)
    .values({
      conversationId: conv.id,
      role: "user",
      content: body.data.content,
    })
    .returning();

  // Build conversation history for AI
  const history = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conv.id))
    .orderBy(messagesTable.createdAt);

  const chatMessages = history.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  // Inject physics context into last user message if provided
  if (body.data.physicsContext) {
    const lastMsg = chatMessages[chatMessages.length - 1];
    if (lastMsg && lastMsg.role === "user") {
      lastMsg.content = `[Current simulation state: ${body.data.physicsContext}]\n\n${lastMsg.content}`;
    }
  }

  // Set SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const anthropic = getAnthropicClient();

  if (!anthropic) {
    // AI not configured — provide a helpful fallback response
    const fallback = `The AI physics agent requires the Anthropic integration to be configured. In the meantime, I can point you to the key equations:\n\nFor a **${conv.title || "Schwarzschild"}** spacetime, the metric is:\n\nds² = −(1 − 2M/r)dt² + (1 − 2M/r)⁻¹dr² + r²dΩ²\n\nThe Christoffel symbols Γᵅ_μν encode how geodesics curve through spacetime.`;

    for (const char of fallback) {
      res.write(`data: ${JSON.stringify({ content: char })}\n\n`);
    }

    // Save fallback response
    await db.insert(messagesTable).values({
      conversationId: conv.id,
      role: "assistant",
      content: fallback,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
    return;
  }

  let fullResponse = "";

  try {
    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: GR_SYSTEM_PROMPT,
      messages: chatMessages,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        fullResponse += event.delta.text;
        res.write(`data: ${JSON.stringify({ content: event.delta.text })}\n\n`);
      }
    }

    // Save assistant response to DB
    await db.insert(messagesTable).values({
      conversationId: conv.id,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Anthropic stream error");
    const errMsg = "The physics agent encountered an error. Please try again.";
    res.write(`data: ${JSON.stringify({ content: errMsg, done: true })}\n\n`);
    res.end();
  }
});

export default router;
