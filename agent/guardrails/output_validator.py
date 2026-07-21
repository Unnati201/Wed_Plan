from config.settings import settings

VALID_CLASSIFICATIONS = {"spam", "unqualified", "qualified", "hot"}

def validate_classification(output: dict) -> tuple[bool, str]:
    if output.get("classification") not in VALID_CLASSIFICATIONS:
        return False, f"Invalid classification: {output.get('classification')}"
    conf = output.get("confidence", 0)
    if not (0.0 <= conf <= 1.0):
        return False, f"Confidence out of range: {conf}"
    return True, ""

def validate_proposal_prices(content_json: dict, vendors_db: list[dict]) -> tuple[bool, list[str]]:
    flagged = []
    vendor_map = {v["name"].lower(): v for v in vendors_db}
    for item in content_json.get("recommended_vendors", []):
        name = item.get("vendor_name", "").lower()
        price = item.get("estimated_price", 0)
        if name in vendor_map:
            db_mid = (vendor_map[name]["budget_min"] + vendor_map[name]["budget_max"]) / 2
            if db_mid > 0 and abs(price - db_mid) / db_mid > settings.PRICE_DEVIATION_THRESHOLD:
                flagged.append(f"{item['vendor_name']}: quoted ₹{price:,.0f} vs DB avg ₹{db_mid:,.0f}")
    return len(flagged) == 0, flagged
