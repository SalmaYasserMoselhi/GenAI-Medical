from pydantic import BaseModel


class ChatRequest(BaseModel):
    thread_id: str
    message: str
    image_base64: str | None = None


class MedicalResponse(BaseModel):
    summary: str
    insights: str
    disclaimer: str = "⚠️ This is not a medical diagnosis. Consult a doctor."


class CaseRecord(BaseModel):
    thread_id: str
    patient_info: str
    diagnosis_summary: str
    location: str | None = None
