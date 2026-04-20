import os
import json
from openai import OpenAI
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv())

# OpenRouter Configuration
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
# OpenRouter Configuration
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

# Model fallbacks to handle rate limits and availability
MODELS = [
    "google/gemini-2.0-flash-lite-001",  # Fast, efficient, typically higher limits
    "meta-llama/llama-3.3-70b-instruct", # Reliable large model
    "qwen/qwen-2.5-72b-instruct",        # Strong reasoning and extraction
    "google/gemini-2.0-flash-001"        # Original model as fallback
]

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY,
)

SYSTEM_PROMPT = """
You are an expert Applicant Tracking System (ATS) and Senior Technical Recruiter.
Analyze the provided resume text and provide a detailed assessment in JSON format.

The JSON should contain:
1. "ats_score": An integer from 0 to 100 based on standard ATS algorithms.
2. "feedback": A list of simple strings (sentences) highlighting main strengths and weaknesses.
3. "suggestions": A list of simple strings (action items) for improvements.
4. "keyword_gaps": A list of missing industry-standard keywords.
5. "improved_summary": A professional high-impact summary statement.

Be critical but constructive. Focus on impact, quantification of achievements, and clarity.
"""

def analyze_resume(resume_text):
    if not OPENROUTER_API_KEY or "your_openrouter_api_key" in OPENROUTER_API_KEY:
        return {"error": "OpenRouter API Key is missing or invalid in your .env file."}

    last_error = ""
    for model in MODELS:
        try:
            print(f"Attempting analysis with model: {model}")
            response = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": f"Analyze this resume text:\n\n{resume_text}"}
                ],
                response_format={"type": "json_object"},
                max_tokens=2000
            )
            
            analysis = json.loads(response.choices[0].message.content)
            # Add metadata about which model was used
            analysis["model_used"] = model
            return analysis
            
        except Exception as e:
            last_error = str(e)
            print(f"Model {model} failed: {last_error}")
            # If it's a rate limit or provider error, try the next model
            if "429" in last_error or "rate-limit" in last_error.lower() or "provider" in last_error.lower():
                continue
            else:
                continue
                
    return {"error": f"All models failed to analyze the resume. Last error: {last_error}"}
