
from datetime import datetime, timedelta


# Official response-time rules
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
        "description": "Voltage variation improvement"
    },
    "voltage_network_11kv_120_days": {
        "days": 120,
        "description": "Voltage network enhancement - up to 11 KV"
    },
    "voltage_network_33kv_180_days": {
        "days": 180,
        "description": "Voltage network enhancement - up to 33 KV"
    },
    "burnt_meter_30_working_days": {
        "working_days": 30,
        "description": "Burnt meter - not attributable to consumer"
    },
    "burnt_meter_15_days": {
        "days": 15,
        "description": "Burnt meter - other cases after payment"
    }
}


def add_working_days(start_date, working_days):
    """Add working days, excluding Saturdays and Sundays."""

    current_date = start_date
    added_days = 0

    while added_days < working_days:
        current_date += timedelta(days=1)

        if current_date.weekday() < 5:
            added_days += 1

    return current_date


def calculate_deadline(complaint_datetime, rule_code):
    """Calculate deadline using an explicitly selected official rule."""

    if rule_code not in SLA_RULES:
        raise ValueError("Unknown SLA rule code")

    rule = SLA_RULES[rule_code]

    if "hours" in rule:
        deadline = complaint_datetime + timedelta(
            hours=rule["hours"]
        )

    elif "working_days" in rule:
        deadline_date = add_working_days(
            complaint_datetime.date(),
            rule["working_days"]
        )

        deadline = datetime.combine(
            deadline_date,
            complaint_datetime.time()
        )

    else:
        deadline = complaint_datetime + timedelta(
            days=rule["days"]
        )

    return deadline


def assess_deadline(
    complaint_datetime,
    rule_code=None,
    current_datetime=None,
    safety_urgent=False
):
    """
    Assess complaint deadline and urgency.

    No rule is automatically assigned based only on complaint type.
    An explicitly verified rule_code must be provided.
    """

    if current_datetime is None:
        current_datetime = datetime.now()

    if complaint_datetime.tzinfo != current_datetime.tzinfo:
        raise ValueError(
            "Complaint and current datetime must use the same timezone"
        )

    if safety_urgent:
        priority = "URGENT"
    else:
        priority = "NORMAL"

    if rule_code is None or rule_code not in SLA_RULES:
        return {
            "deadline": None,
            "sla_status": "DEADLINE_NOT_CONFIGURED",
            "priority": priority,
            "hours_remaining": None,
            "message": (
                "Applicable official SLA rule needs verification."
            )
        }

    deadline = calculate_deadline(
        complaint_datetime,
        rule_code
    )

    remaining_seconds = (
        deadline - current_datetime
    ).total_seconds()

    hours_remaining = round(
        remaining_seconds / 3600, 2
    )

    if remaining_seconds < 0:
        sla_status = "OVERDUE"

    elif remaining_seconds <= 6 * 3600:
        sla_status = "DUE_SOON"

    else:
        sla_status = "ON_TRACK"

    return {
        "deadline": deadline.isoformat(),
        "rule": SLA_RULES[rule_code]["description"],
        "sla_status": sla_status,
        "priority": priority,
        "hours_remaining": hours_remaining,
        "message": {
            "OVERDUE": "Complaint has exceeded its SLA deadline.",
            "DUE_SOON": "Complaint is approaching its SLA deadline.",
            "ON_TRACK": "Complaint is within its SLA deadline."
        }[sla_status]
    }
