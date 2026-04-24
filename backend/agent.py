from dotenv import load_dotenv
from langchain_core.messages import ToolMessage, RemoveMessage, SystemMessage
from langchain_openai import ChatOpenAI
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.prebuilt import create_react_agent

from .tools import save_case, search_hospital

load_dotenv()

SYSTEM_PROMPT = """You are a Medical AI Assistant. You help patients by analyzing their symptoms,
lab results, and medical images (MRI/scans).

Your capabilities:
- Analyze text symptoms and medical image descriptions
- Provide general medical insights and case summaries
- Search for nearby hospitals when the user asks (use search_hospital tool)
- Save case records when relevant (use save_case tool)

Rules:
- NEVER provide a diagnosis or prescribe medication
- Only use tools when the user explicitly asks or when it is clearly needed
- Be empathetic, clear, and concise
- Always end your response with: ⚠️ This is not a medical diagnosis. Consult a doctor."""

_checkpointer = InMemorySaver()
_llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)


def trim_and_summarize(messages: list) -> list:
    """Message trimming + summarization for context optimization.

    Removes old ToolMessages and keeps only the last few exchanges
    to stay within token limits — mirrors the CLAUDE.md pattern of
    SummarizationMiddleware(trigger=500 tokens) + trim_messages.
    """
    system = SystemMessage(content=SYSTEM_PROMPT)

    tool_free = [m for m in messages if not isinstance(m, ToolMessage)]

    if len(tool_free) > 6:
        kept = tool_free[-4:]
        older = tool_free[:-4]
        summary_parts = []
        for m in older:
            role = "User" if getattr(m, "type", "") == "human" else "Assistant"
            text = m.content if isinstance(m.content, str) else str(m.content)
            summary_parts.append(f"{role}: {text[:120]}")
        summary_text = "Summary of earlier conversation:\n" + "\n".join(summary_parts)
        return [system, SystemMessage(content=summary_text)] + kept

    return [system] + tool_free


agent = create_react_agent(
    model=_llm,
    tools=[search_hospital, save_case],
    checkpointer=_checkpointer,
    prompt=trim_and_summarize,
)
