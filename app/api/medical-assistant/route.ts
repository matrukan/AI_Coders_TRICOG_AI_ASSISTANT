import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { session_state, ...data } = body

    const crewAIResponse = await fetch("YOUR_CREW_AI_BACKEND_URL", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Add any required authentication headers
      },
      body: JSON.stringify({
        ...data,
        session_state,
      }),
    })

    const result = await crewAIResponse.json()

    return NextResponse.json(result)
  } catch (error) {
    console.error("API Error:", error)

    // Fallback response for demo purposes
    const { session_state } = await request.json()

    if (session_state === "collecting_basic_info") {
      return NextResponse.json({
        session_id: `session_${Date.now()}`,
        status: "success",
      })
    } else if (session_state === "analyse_symptoms") {
      return NextResponse.json({
        followup_questions: [
          "How long have you been experiencing these symptoms?",
          "On a scale of 1-10, how would you rate your pain level?",
          "Have you taken any medication for these symptoms?",
        ],
        status: "success",
      })
    }

    return NextResponse.json({ status: "success" })
  }
}
