"""
FleetSaathi Navigator - Gradio Space for Hugging Face

Copy this file to your Space as app.py.
The endpoint /call/navigate will be available for your Angular chatbot.

Requirements: gradio>=4.0 (default on HF Spaces)
"""

import gradio as gr

# FleetSaathi routes: list of (keywords, route_or_response)
# route_or_response: either "/path" (then we format as navigation) or plain text
ROUTES = [
    # GPS & tracking
    ("gps", "/gps"),
    ("map", "/gps"),
    ("live tracking", "/gps"),
    ("vehicle location", "/gps"),
    ("dashcam", "/gps"),
    ("command center", "/gps"),
    # Trip
    ("trip dashboard", "/trip-dashboard"),
    ("trip", "/trip"),
    ("plan trip", "/trip"),
    ("schedule trip", "/trip"),
    # Vehicle
    ("vehicle dashboard", "/vehicle-dashboard"),
    ("vehicle register", "/vehicle-register"),
    ("add vehicle", "/vehicle-register"),
    # Maintenance
    ("maintenance", "/maintenance-dashboard"),
    ("service schedule", "/service-schedule"),
    ("service entry", "/service-entry"),
    ("service dashboard", "/service-dashboard"),
    ("maintenance template", "/maintenance-template"),
    # Fuel
    ("fuel dashboard", "/fuel-dashboard"),
    ("fuel entry", "/fuel-entry"),
    ("fuel statement", "/fuel-statement-upload"),
    ("petro card", "/petro-card"),
    # Document
    ("document", "/document-dashboard"),
    ("document hub", "/document-dashboard"),
    ("document renewal", "/document-renewal"),
    ("document master", "/document-master"),
    ("document schedule", "/document-schedule"),
    # Tyre
    ("tyre", "/tyre"),
    ("tyre dashboard", "/tyre-dashboard"),
    # Inspection
    ("inspection", "/inspection-entry"),
    ("inspection template", "/inspection-template"),
    ("pre trip", "/inspection-entry"),
    # FASTag
    ("fastag", "/fast-tag"),
    ("fast tag", "/fast-tag"),
    ("fastag recharge", "/fasttag-recharge"),
    ("assign fastag", "/assign-fasttag"),
    # Other
    ("inventory", "/inventory"),
    ("issue dashboard", "/issue-dashboard"),
    ("report issue", "/report-issue-entry"),
    ("reports", "/report"),
    ("report list", "/report-list"),
    ("users", "/users"),
    ("profile", "/profile"),
    ("roles", "/roles"),
    ("notification", "/notification-settings"),
    ("faults", "/faults-tracker"),
    ("vehicle tracker", "/vehicle-tracker"),
    ("outward", "/out-ward-dashboard"),
    ("import export", "/import-export"),
    ("logs", "/logs"),
    ("company master", "/company-master"),
    ("location master", "/location-master"),
    ("employee master", "/employee-master"),
    ("vendor master", "/vendor-master"),
    ("part master", "/part-master"),
    ("auth", "/auth"),
    ("login", "/auth"),
]


def navigate(query: str) -> str:
    """Map user question to a FleetSaathi route or a text response."""
    if not query or not query.strip():
        return (
            "Ask me where to go, e.g. \"Take me to GPS\", \"Open trip dashboard\", "
            "\"Where is document hub?\" or type **help** to see options."
        )
    q = query.strip().lower()
    # Help
    if q in ("help", "menu", "options", "all pages", "what can you do"):
        return """**Available navigation (examples):**
• GPS, Map, Live tracking → `/gps`
• Trip Dashboard, Plan trip → `/trip-dashboard`, `/trip`
• Vehicle Dashboard, Add vehicle → `/vehicle-dashboard`, `/vehicle-register`
• Maintenance, Service schedule → `/maintenance-dashboard`, `/service-schedule`
• Fuel, Fuel entry → `/fuel-dashboard`, `/fuel-entry`
• Document, Renewal → `/document-dashboard`, `/document-renewal`
• Tyre, Inspection, FASTag, Reports, Inventory, Users, Roles

Just say e.g. \"Take me to GPS\" or \"Open document hub\"."""
    # Match by keywords
    for keywords, route_or_text in ROUTES:
        if keywords in q:
            if route_or_text.startswith("/"):
                return f"Navigate to: `{route_or_text}` — use the sidebar or open this route in the app."
            return route_or_text
    # No match
    return (
        "I couldn't find that page. Try: \"Take me to GPS\", \"Open trip dashboard\", "
        "\"Document hub\", or type **help** for options."
    )


# Gradio UI – one input, one output, Submit with api_name="navigate"
with gr.Blocks(title="FleetSaathi Navigator AI", theme=gr.themes.Soft()) as demo:
    gr.Markdown("# FleetSaathi Navigator AI\n\nYour AI assistant for fleet management and navigation.\n\nAsk FleetSaathi (e.g., 'Where is GPS?' or 'What is the Document Hub?')")
    inp = gr.Textbox(
        label="Ask",
        placeholder="e.g. Take me to GPS, Open trip dashboard, Where is document hub?",
        lines=1,
    )
    out = gr.Markdown(label="Response")
    btn = gr.Button("Submit")
    btn.click(
        fn=navigate,
        inputs=inp,
        outputs=out,
        api_name="navigate",  # This exposes POST/GET /call/navigate
    )

demo.launch()
