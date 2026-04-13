# ===== IMPORTS =====
import requests
from requests.auth import HTTPBasicAuth
import os
from dotenv import load_dotenv
import google.generativeai as genai

# ===== LOAD ENV =====
load_dotenv()

# ===== ENV VARIABLES =====
API_TOKEN = os.getenv("JIRA_API_TOKEN")
EMAIL = os.getenv("JIRA_EMAIL")
JIRA_URL = os.getenv("JIRA_URL")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# ===== CONFIGURE GEMINI =====
genai.configure(api_key=GEMINI_API_KEY)


# ===== FETCH JIRA ISSUE =====
def fetch_jira_issue(issue_key):
    url = f"{JIRA_URL}/rest/api/3/issue/{issue_key}"

    response = requests.get(
        url,
        auth=HTTPBasicAuth(EMAIL, API_TOKEN),
        headers={"Accept": "application/json"}
    )

    if response.status_code != 200:
        print("❌ Failed to fetch Jira issue")
        print(response.text)
        return None

    data = response.json()

    summary = data["fields"]["summary"]
    description = data["fields"]["description"]

    return f"Summary: {summary}\nDescription: {description}"


# ===== GENERATE TEST CASES =====
def generate_test_cases(jira_text):
    try:
        model = genai.GenerativeModel("models/gemini-2.5-flash")

        prompt = f"""
        You are a QA engineer.

        Analyze the following Jira user story and generate detailed test cases.

        User Story:
        {jira_text}

        Instructions:
        - Include positive, negative, and edge cases
        - Cover UI, validation, and error handling
        - Assume it is a web application

        Format:
        TC ID | Scenario | Steps | Expected Result
        """

        response = model.generate_content(prompt)

        return response.text

    except Exception as e:
        print("❌ Error generating test cases:", e)
        return None


# ===== GENERATE PLAYWRIGHT SCRIPT =====
def generate_script(test_cases):
    try:
        model = genai.GenerativeModel("models/gemini-2.5-flash")

        # limit size to avoid delay
        short_cases = test_cases[:2000]

        prompt = f"""
        Convert the following test cases into Playwright TypeScript script.

        Use:
        - test(), expect()
        - simple structure
        - realistic flow

        Test Cases:
        {short_cases}
        """

        response = model.generate_content(prompt)

        return response.text

    except Exception as e:
        print("❌ Error generating script:", e)
        return None


# ===== MAIN EXECUTION =====
if __name__ == "__main__":

    issue_key = input("Enter Jira Issue Key (e.g., SAM1-1): ")

    print("\n🚀 Fetching Jira Data...\n")

    jira_data = fetch_jira_issue(issue_key)

    if not jira_data:
        print("❌ Jira fetch failed")
        exit()

    print("📌 JIRA DATA:\n")
    print(jira_data)

    print("\n🤖 Generating Test Cases...\n")

    test_cases = generate_test_cases(jira_data)

    if not test_cases:
        print("❌ Failed to generate test cases")
        exit()

    print("🧪 TEST CASES:\n")
    print(test_cases)

    # Save test cases
    with open("test_cases.txt", "w", encoding="utf-8") as f:
        f.write(test_cases)

    print("\n🤖 Generating Playwright Script...\n")

    script = generate_script(test_cases)

    if not script:
        print("❌ Failed to generate script")
        exit()

    print("📜 PLAYWRIGHT SCRIPT:\n")
    print(script)

    # Save script
    with open("test_script.ts", "w", encoding="utf-8") as f:
        f.write(script)

    print("\n✅ DONE!")
    print("✔ test_cases.txt created")
    print("✔ test_script.ts created")