"""
AI 聊天机器人后端服务
使用 FastAPI + OpenAI API
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict
import openai
import json
import os
from datetime import datetime

app = FastAPI(title="AI Chatbot API")

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 配置文件路径
SETTINGS_FILE = os.path.join(os.path.dirname(__file__), 'settings.json')

# 消息历史
message_history: List[Dict[str, str]] = [
    {"role": "system", "content": "你是一个友好的AI助手，请用简洁清晰的方式回答用户的问题。"}
]

class ChatRequest(BaseModel):
    message: str

class Settings(BaseModel):
    apiKey: Optional[str] = ""
    model: Optional[str] = "gpt-3.5-turbo"

def load_settings() -> Settings:
    """加载设置"""
    if os.path.exists(SETTINGS_FILE):
        try:
            with open(SETTINGS_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return Settings(**data)
        except Exception:
            pass
    return Settings()

def save_settings(settings: Settings) -> bool:
    """保存设置"""
    try:
        with open(SETTINGS_FILE, 'w', encoding='utf-8') as f:
            json.dump(settings.dict(), f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"保存设置失败: {e}")
        return False

@app.get("/")
def root():
    return {"message": "AI Chatbot API is running", "time": datetime.now().isoformat()}

@app.get("/settings")
def get_settings():
    """获取设置"""
    settings = load_settings()
    # 不返回完整的API Key
    return {
        "apiKey": settings.apiKey[:10] + "***" if settings.apiKey else "",
        "model": settings.model
    }

@app.post("/settings")
def update_settings(settings: Settings):
    """更新设置"""
    if save_settings(settings):
        return {"success": True, "message": "设置已保存"}
    raise HTTPException(status_code=500, detail="保存设置失败")

@app.post("/chat")
def chat(request: ChatRequest):
    """处理聊天请求"""
    settings = load_settings()
    
    if not settings.apiKey:
        return {"error": "请先在设置中配置 API Key"}
    
    # 配置 OpenAI
    openai.api_key = settings.apiKey
    
    # 添加用户消息到历史
    message_history.append({"role": "user", "content": request.message})
    
    try:
        # 调用 OpenAI API
        response = openai.ChatCompletion.create(
            model=settings.model,
            messages=message_history,
            temperature=0.7,
            max_tokens=2000
        )
        
        # 获取AI回复
        ai_message = response.choices[0].message.content
        
        # 添加AI回复到历史
        message_history.append({"role": "assistant", "content": ai_message})
        
        # 限制历史长度，防止超出token限制
        if len(message_history) > 20:
            message_history = [message_history[0]] + message_history[-19:]
        
        return {"response": ai_message}
    
    except openai.error.AuthenticationError:
        return {"error": "API Key 无效，请检查设置"}
    except openai.error.RateLimitError:
        return {"error": "请求频率超限，请稍后再试"}
    except openai.error.APIError as e:
        return {"error": f"API 错误: {str(e)}"}
    except Exception as e:
        return {"error": f"发生错误: {str(e)}"}

@app.post("/clear")
def clear_history():
    """清空聊天历史"""
    global message_history
    message_history = [
        {"role": "system", "content": "你是一个友好的AI助手，请用简洁清晰的方式回答用户的问题。"}
    ]
    return {"success": True, "message": "历史已清空"}

if __name__ == "__main__":
    import uvicorn
    print("🚀 AI Chatbot 服务已启动: http://localhost:8000")
    uvicorn.run(app, host="127.0.0.1", port=8000)
