
from datetime import datetime, timedelta

# Existing SLA rules supplied for the project.
# Verify applicability with the relevant DISCOM before claiming official compliance.

SLA_RULES = {
    "normal_fuse_off_urban": {
        "hours": 6,
        "description": "Normal Fuse-off - Urban"
    },
    "normal_fuse_off_rural": {
        "hours": 24,
        "description": "Normal Fuse-off - Rural"
    },
    "line_breakdown_urban": {
        "hours": 12,
        "description": "Line Breakdown - Urban"
    },
    "line_breakdown_rural": {
        "hours": 24,
        "description": "Line Breakdown - Rural"
    },
    "major_breakdown_urban": {
        "hours": 24,
        "description": "Major Breakdown - Urban"
    },
    "major_breakdown_rural": {
        "hours": 48,
        "description": "Major Breakdown - Rural"
    },
    "transformer_failure_urban": {
        "hours": 24,
        "description": "Transformer Failure - Urban"
    },
    "transformer_failure_rural": {
        "hours": 48,
        "description": "Transformer Failure - Rural"
    },
    "billing": {
        "days": 30,
        "description": "Electricity Billing Complaint"
    },
    "voltage_variation_15_days": {
        "days": 15,
        "description": "Voltage Variation Improvement"
    },
    "voltage_network_11kv_120_days": {
        "days": 120,
        "description": "Voltage Network Enhancement - 11 KV"
    },
    "voltage_network_33kv_180_days": {
        "days": 180,
        "description": "Voltage Network Enhancement - 33 KV"
    },
    "burnt_meter_30_working_days": {
        "working_days": 30,
        "description": "Burnt Meter - Not Attributable to Consumer"
    },
    "burnt_meter_15_days": {
        "days": 15,
        "description": "Burnt Meter - Other Cases After Payment"
    }
}

# Category mapping. Urban/rural-specific rules are deliberately
# not selected automatically without verified location information.
CATEGORY_SLA_MAP = {
    "billing issue": "billing",
    "billing": "billing",
    "voltage issue": "voltage_variation_15_days",
    "voltage variation": "voltage_variation_15_days",
    "meter issue": None,
    "burnt meter": None,
    "transformer issue": None,
    "line breakdown": None,
    "power supply issue": None,
    "electrical safety issue": None,
    "new connection": None,
    "street light issue": None,
    "other": None
}


def add_working_days(start_date, working_days):
    current_date = start_date
    added_days = 0

    while added_days < working_days:
        current_date += timedelta(days=1)

        if current_date.weekday() < 5:
            added_days += 1

    return current_date


def calculate_deadline(complaint_datetime, rule_code):
    if rule_code not in SLA_RULES:
        raise ValueError("Unknown SLA rule code")

    rule = SLA_RULES[rule_code]

    if "hours" in rule:
        return complaint_datetime + timedelta(hours=rule["hours"])

    if "working_days" in rule:
        deadline_date = add_working_days(
            complaint_datetime.date(),
            rule["working_days"]
        )
        return datetime.combine(
            deadline_date,
            complaint_datetime.time()
        )

    return complaint_datetime + timedelta(days=rule["days"])


def get_rule_for_category(category):
    if not category:
        return None

    return CATEGORY_SLA_MAP.get(category.strip().lower())


def assess_deadline(
    complaint_datetime,
    rule_code=None,
    current_datetime=None,
    safety_urgent=False,
    complaint_category=None
):
    if current_datetime is None:
        current_datetime = datetime.now()

    if complaint_datetime.tzinfo != current_datetime.tzinfo:
        raise ValueError(
            "Complaint and current datetime must use the same timezone"
        )

    if rule_code is None and complaint_category:
        rule_code = get_rule_for_category(complaint_category)

    priority = "URGENT" if safety_urgent else "NORMAL"

    if rule_code is None or rule_code not in SLA_RULES:
        return {
            "deadline": None,
            "sla_status": "DEADLINE_NOT_CONFIGURED",
            "priority": priority,
            "hours_remaining": None,
            "rule": None,
            "message": (
                "No verified applicable SLA rule. "
                "Officer must confirm the correct rule."
            )
        }

    deadline = calculate_deadline(
        complaint_datetime,
        rule_code
    )

    remaining_seconds = (
        deadline - current_datetime
    ).total_seconds()

    hours_remaining = round(remaining_seconds / 3600, 2)

    if remaining_seconds < 0:
        sla_status = "OVERDUE"
    elif remaining_seconds <= 6 * 3600:
        sla_status = "DUE_SOON"
    else:
        sla_status = "ON_TRACK"

    messages = {
        "OVERDUE": "Complaint has exceeded its configured SLA deadline.",
        "DUE_SOON": "Complaint is approaching its configured SLA deadline.",
        "ON_TRACK": "Complaint is within its configured SLA deadline."
    }

    return {
        "deadline": deadline.isoformat(),
        "rule": SLA_RULES[rule_code]["description"],
        "sla_status": sla_status,
        "priority": priority,
        "hours_remaining": hours_remaining,
        "message": messages[sla_status]
    }
