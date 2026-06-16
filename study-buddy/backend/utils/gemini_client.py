"""
Google Gemini API client utility
"""
import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

def get_gemini_model():
    """Initialize and return Gemini model"""
    api_key = os.getenv('GEMINI_API_KEY')
    if not api_key:
        raise ValueError("GEMINI_API_KEY not set in environment variables")
    genai.configure(api_key=api_key)
    return genai.GenerativeModel('gemini-1.5-flash')


def gemini_generate(prompt: str, system_instruction: str = None) -> str:
    """Generate content using Gemini API"""
    try:
        model = get_gemini_model()
        if system_instruction:
            full_prompt = f"{system_instruction}\n\n{prompt}"
        else:
            full_prompt = prompt
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        raise RuntimeError(f"Gemini API error: {str(e)}")


def gemini_chat(messages: list, system_instruction: str = None) -> str:
    """Multi-turn chat using Gemini API"""
    try:
        model = get_gemini_model()
        chat = model.start_chat(history=[])
        
        if system_instruction:
            chat.send_message(system_instruction)
        
        response = None
        for msg in messages:
            if msg['role'] == 'user':
                response = chat.send_message(msg['content'])
        
        return response.text if response else ""
    except Exception as e:
        raise RuntimeError(f"Gemini chat error: {str(e)}")
