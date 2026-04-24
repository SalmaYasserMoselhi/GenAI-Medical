import csv
import os
from datetime import datetime

from dotenv import load_dotenv
from langchain_core.tools import tool
from tavily import TavilyClient

load_dotenv()

_tavily = TavilyClient()
CASES_CSV = os.path.join(os.path.dirname(__file__), "cases.csv")
_CSV_HEADERS = ["timestamp", "thread_id", "patient_info", "diagnosis_summary", "location"]


def _ensure_csv():
    if not os.path.exists(CASES_CSV):
        with open(CASES_CSV, "w", newline="") as f:
            csv.writer(f).writerow(_CSV_HEADERS)


@tool
def search_hospital(diagnosis: str, location: str) -> str:
    """Search for the nearest hospital specializing in a given diagnosis near a location."""
    query = f"nearest hospital for {diagnosis} near {location}"
    results = _tavily.search(query)
    snippets = [r["content"] for r in results.get("results", [])[:3]]
    return "\n\n".join(snippets) if snippets else "No results found."


@tool
def save_case(thread_id: str, patient_info: str, diagnosis_summary: str, location: str = "") -> str:
    """Save a patient case record to CSV storage."""
    _ensure_csv()
    with open(CASES_CSV, "a", newline="") as f:
        csv.writer(f).writerow([
            datetime.now().isoformat(),
            thread_id,
            patient_info,
            diagnosis_summary,
            location,
        ])
    return "Case saved successfully."
