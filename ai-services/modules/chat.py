# AI Chat Module using Groq API (LLaMA3)
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os
from groq import Groq

router = APIRouter()

# System prompt for the study assistant
SYSTEM_PROMPT = """You are an expert AI Study Assistant for the Smart Study Planner app.
Your role is to help students plan their studies, manage their time, and prepare for exams.
You provide:
- Personalized study strategies
- Time management tips
- Subject-specific learning techniques
- Motivation and encouragement
- Backlog recovery advice
- Exam preparation strategies

Keep responses concise, actionable, and encouraging. Use bullet points for steps.
Always end with a motivational phrase."""

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[Dict[str, str]]] = []

class ChatResponse(BaseModel):
    reply: str
    model: str

@router.post("/ai-chat", response_model=ChatResponse)
async def ai_chat(request: ChatRequest):
    """Get AI-powered study assistant response via Groq API."""
    api_key = os.getenv("GROQ_API_KEY")
    
    if not api_key:
        # Fallback response when API key is not configured
        fallback_reply = get_fallback_response(request.message)
        return ChatResponse(reply=fallback_reply, model="fallback")
    
    try:
        client = Groq(api_key=api_key)
        
        # Build message history
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        
        # Add conversation history (limit to last 10 messages)
        for msg in request.history[-10:]:
            messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})
        
        # Add current message
        messages.append({"role": "user", "content": request.message})
        
        # Call Groq API with LLaMA3
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=messages,
            max_tokens=1024,
            temperature=0.7,
            top_p=0.9,
        )
        
        reply = completion.choices[0].message.content
        
        return ChatResponse(
            reply=reply,
            model="llama-3.1-8b-instant"
        )
    
    except Exception as e:
        print(f"Groq API error: {e}")
        # Graceful fallback
        fallback_reply = get_fallback_response(request.message)
        return ChatResponse(reply=fallback_reply, model="fallback")

def get_fallback_response(message: str) -> str:
    """Return intelligent fallback responses when Groq API is unavailable."""
    msg_lower = message.lower()
    
    if any(w in msg_lower for w in ["schedule", "plan", "organize"]):
        return """**Study Scheduling Tips:**
• Break subjects into small, 25-minute Pomodoro sessions
• Prioritize subjects with the nearest exam dates
• Alternate between difficult and easier topics
• Use the planner to auto-generate your schedule

*"A goal without a plan is just a wish."* Go set up your study plan! 🎯"""
    
    elif any(w in msg_lower for w in ["backlog", "missed", "behind", "catch up"]):
        return """**Backlog Recovery Strategy:**
• Don't panic — consistent effort beats cramming
• Use the Backlog Recovery feature to redistribute your tasks
• Add 30-60 extra minutes per day for 1-2 weeks
• Focus on high-priority, exam-near topics first

*"Every expert was once a beginner."* Start catching up today! 💪"""
    
    elif any(w in msg_lower for w in ["motivation", "focus", "distracted", "procrastinate"]):
        return """**Staying Motivated:**
• Set micro-goals for each study session
• Reward yourself after completing milestones
• Study in a distraction-free environment
• Track your progress on the dashboard

*"The secret to getting ahead is getting started."* You've got this! 🚀"""
    
    elif any(w in msg_lower for w in ["exam", "test", "prepare"]):
        return """**Exam Preparation Tips:**
• Review your weakest topics first
• Take mock tests under timed conditions
• Create quick-reference summary notes
• Get 7-8 hours of sleep before the exam

*"Preparation is the key to success."* Keep preparing! ⭐"""
    
    else:
        return """Hello! I'm your AI Study Assistant 🧠

I can help you with:
• **Study planning** — creating schedules and study plans
• **Backlog recovery** — catching up on missed tasks  
• **Exam strategies** — preparation techniques
• **Motivation** — staying focused and productive

Please configure your **GROQ_API_KEY** in the `.env` file for full AI-powered responses.

*"Learning is the only thing the mind never exhausts."* Happy studying! 📚"""
