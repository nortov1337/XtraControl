import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { getOwnedSession } from "@/lib/terminal"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authSession = await auth.api.getSession({ headers: await headers() })
  if (!authSession?.user) {
    return new Response("Unauthorized", { status: 401 })
  }

  const { id } = await params
  const url = new URL(request.url)
  const sessionId = url.searchParams.get("sessionId")

  if (!sessionId) {
    return new Response("sessionId required", { status: 400 })
  }

  const session = getOwnedSession(sessionId, authSession.user.id, id)
  if (!session || !session.stream) {
    return new Response("Session not found", { status: 404 })
  }

  const stream = session.stream
  const encoder = new TextEncoder()

  const body = new ReadableStream({
    start(controller) {
      const onData = (data: Buffer) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ data: data.toString("base64") })}\n\n`))
      }
      const onClose = () => {
        controller.enqueue(encoder.encode("data: {\"type\":\"close\"}\n\n"))
        controller.close()
      }
      const onError = (err: Error) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "error", message: err.message })}\n\n`))
        controller.close()
      }

      stream.on("data", onData)
      stream.on("close", onClose)
      stream.on("error", onError)

      request.signal.addEventListener("abort", () => {
        stream.removeListener("data", onData)
        stream.removeListener("close", onClose)
        stream.removeListener("error", onError)
      })
    },
  })

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  })
}
