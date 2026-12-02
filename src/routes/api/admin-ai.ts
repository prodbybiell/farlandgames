import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/admin-ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleAdminAiRequest } = await import("@/lib/admin-ai.server");
        return handleAdminAiRequest(request);
      },
    },
  },
});