"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Send, Bot, User } from "lucide-react"
import symptomsData from "@/data/symptoms-dataset.json"

type SessionState = "collecting_name" | "collecting_email" | "collecting_symptoms" | "asking_questions" | "completed"

interface Message {
  id: string
  type: "bot" | "user"
  content: string
  timestamp: Date
}

interface PatientInfo {
  name: string
  email: string
}

interface QuestionAnswer {
  question: string
  answer: string
}

interface PatientData {
  name: string
  email: string
  symptoms: string[]
  questionAnswers: QuestionAnswer[]
}

export default function MedicalChatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "bot",
      content: "Hello! I'm your medical assistant. To get started, please provide your full name.",
      timestamp: new Date(),
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [sessionState, setSessionState] = useState<SessionState>("collecting_name")
  const [patientInfo, setPatientInfo] = useState<PatientInfo>({ name: "", email: "" })
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [allQuestions, setAllQuestions] = useState<string[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [questionAnswers, setQuestionAnswers] = useState<QuestionAnswer[]>([])

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const findMatchingQuestions = (userSymptoms: string[]) => {
    const matchedQuestions: string[] = []

    userSymptoms.forEach((userSymptom) => {
      symptomsData.forEach((symptomData) => {
        // Check if user symptom matches any symptom in the dataset (case insensitive)
        if (
          symptomData.symptom.toLowerCase().includes(userSymptom.toLowerCase()) ||
          userSymptom.toLowerCase().includes(symptomData.symptom.toLowerCase())
        ) {
          // Extract all questions from all categories
          Object.values(symptomData.follow_up_questions).forEach((questionCategory) => {
            if (Array.isArray(questionCategory)) {
              matchedQuestions.push(...questionCategory)
            }
          })
        }
      })
    })

    // Remove duplicates
    return [...new Set(matchedQuestions)]
  }

  const logPatientData = (finalData: PatientData) => {
    console.log("=== COMPLETE PATIENT DATA ===")
    console.log("Name:", finalData.name)
    console.log("Email:", finalData.email)
    console.log("Symptoms:", finalData.symptoms)
    console.log("Questions and Answers:")
    finalData.questionAnswers.forEach((qa, index) => {
      console.log(`${index + 1}. Q: ${qa.question}`)
      console.log(`   A: ${qa.answer}`)
    })
    console.log("===============================")
  }

  const addBotMessage = (content: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      type: "bot",
      content,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, newMessage])
  }

  const addUserMessage = (content: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, newMessage])
  }

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userInput = inputValue.trim()
    addUserMessage(userInput)
    setInputValue("")

    if (sessionState === "collecting_name") {
      setPatientInfo((prev) => ({ ...prev, name: userInput }))
      setSessionState("collecting_email")
      addBotMessage("Thank you! Now please provide your email address.")
    } else if (sessionState === "collecting_email") {
      setPatientInfo((prev) => ({ ...prev, email: userInput }))
      setSessionState("collecting_symptoms")
      addBotMessage(
        "Perfect! Now please describe your symptoms. You can add them one by one, and when you're done, just type 'done' or 'finished'.",
      )
    } else if (sessionState === "collecting_symptoms") {
      if (userInput.toLowerCase() === "done" || userInput.toLowerCase() === "finished") {
        if (symptoms.length > 0) {
          const matchedQuestions = findMatchingQuestions(symptoms)

          if (matchedQuestions.length > 0) {
            setAllQuestions(matchedQuestions)
            setCurrentQuestionIndex(0)
            setSessionState("asking_questions")
            addBotMessage(
              `Thank you! I found ${matchedQuestions.length} relevant questions based on your symptoms. Let me ask them one by one.`,
            )
            setTimeout(() => {
              addBotMessage(matchedQuestions[0])
            }, 1000)
          } else {
            addBotMessage("I couldn't find specific questions for your symptoms, but thank you for the information.")
            setSessionState("completed")
            logPatientData({
              name: patientInfo.name,
              email: patientInfo.email,
              symptoms: symptoms,
              questionAnswers: [],
            })
          }
        } else {
          addBotMessage("Please add at least one symptom before finishing.")
        }
      } else {
        setSymptoms((prev) => [...prev, userInput])
        addBotMessage(`Added: "${userInput}". Please add another symptom or type 'done' when finished.`)
      }
    } else if (sessionState === "asking_questions") {
      const newQA: QuestionAnswer = {
        question: allQuestions[currentQuestionIndex],
        answer: userInput,
      }
      setQuestionAnswers((prev) => [...prev, newQA])

      if (currentQuestionIndex < allQuestions.length - 1) {
        // Ask next question
        setCurrentQuestionIndex((prev) => prev + 1)
        addBotMessage(allQuestions[currentQuestionIndex + 1])
      } else {
        // All questions answered
        const finalAnswers = [...questionAnswers, newQA]
        setSessionState("completed")
        addBotMessage(
          "Thank you for answering all the questions! Your consultation is complete. All your information has been recorded.",
        )

        logPatientData({
          name: patientInfo.name,
          email: patientInfo.email,
          symptoms: symptoms,
          questionAnswers: finalAnswers,
        })
      }
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto h-screen flex flex-col">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Medical Assistant Chatbot</h1>
          <p className="text-gray-600">Local symptom-based consultation</p>
        </div>

        {/* Chat Messages */}
        <Card className="flex-1 flex flex-col">
          <CardContent className="flex-1 p-4 overflow-y-auto">
            <div className="space-y-4">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.type === "user" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {message.type === "bot" && <Bot className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                      {message.type === "user" && <User className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                      <div className="flex-1">
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${message.type === "user" ? "text-blue-100" : "text-gray-500"}`}>
                          {message.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Show symptoms collected */}
              {symptoms.length > 0 && sessionState === "collecting_symptoms" && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg p-3 bg-gray-50 border">
                    <p className="text-sm font-medium mb-2">Symptoms collected:</p>
                    <div className="flex flex-wrap gap-1">
                      {symptoms.map((symptom, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {symptom}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Show progress during questions */}
              {sessionState === "asking_questions" && allQuestions.length > 0 && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg p-3 bg-blue-50 border border-blue-200">
                    <p className="text-sm text-blue-700">
                      Question {currentQuestionIndex + 1} of {allQuestions.length}
                    </p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </CardContent>

          {/* Input Area */}
          {sessionState !== "completed" && (
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message..."
                  className="flex-1"
                />
                <Button onClick={handleSendMessage} disabled={!inputValue.trim()} size="icon">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
