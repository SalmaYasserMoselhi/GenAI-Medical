import json
import os
import csv

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from langchain_core.messages import HumanMessage

from .agent import agent
from .models import ChatRequest, MedicalResponse
from .tools import CASES_CSV, _CSV_HEADERS

app = FastAPI(title="Medical AI Assistant")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/chat")
async def chat(req: ChatRequest):
    content = [{"type": "text", "text": req.message}]

    if req.image_base64:
        content.append({
            "type": "image_url",
            "image_url": {"url": f"data:image/jpeg;base64,{req.image_base64}"},
        })

    async def generate():
        try:
            final_text = ""
            async for event in agent.astream_events(
                {"messages": [HumanMessage(content=content)]},
                config={"configurable": {"thread_id": req.thread_id}},
                version="v2",
            ):
                if event["event"] == "on_chat_model_stream":
                    chunk = event["data"]["chunk"].content
                    if isinstance(chunk, str) and chunk:
                        final_text += chunk
                        yield json.dumps({"chunk": chunk}) + "\n"

            disclaimer = "⚠️ This is not a medical diagnosis. Consult a doctor."
            resp = MedicalResponse(
                summary=final_text[:200] + ("..." if len(final_text) > 200 else ""),
                insights=final_text,
                disclaimer=disclaimer,
            )
            yield json.dumps({"final": resp.model_dump()}) + "\n"

        except Exception as e:
            yield json.dumps({"error": str(e)}) + "\n"

    return StreamingResponse(generate(), media_type="application/x-ndjson")


@app.get("/cases")
async def get_cases():
    if not os.path.exists(CASES_CSV):
        return []
    with open(CASES_CSV, newline="") as f:
        reader = csv.DictReader(f, fieldnames=_CSV_HEADERS)
        next(reader, None)
        return list(reader)
