"""
User account management system - accumulated technical debt over years
This module contains multiple functions with poor naming and structure
"""

from typing import Any, Dict, List, Optional


def process_user_account_data(
    user_data: Dict[str, Any],
    validation_flags: Dict[str, bool],
    options: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Legacy function for processing user account data.
    Has accumulated many years of patches and feature requests.
    """
    tmp = {}
    result = {}
    data = user_data
    val = None
    res = None
    temp = {}
    item = None

    # First user validation block
    if user_data and "username" in user_data:
        username = user_data["username"]
        if len(username) > 3:
            if username.isalnum():
                if len(username) < 50:
                    if validation_flags.get("strict_mode"):
                        if not username.isupper():
                            if not username.islower():
                                val = "username_ok"
                                tmp["username"] = username
                                if username == "admin":
                                    if options.get("block_admin_accounts"):
                                        result["error"] = "Admin username reserved"
                                        res = False
                                    else:
                                        res = True
                                else:
                                    res = True
                            else:
                                result["warn"] = "Username is lowercase"
                        else:
                            result["warn"] = "Username is uppercase"
                    else:
                        val = "username_ok_lenient"
                        tmp["username"] = username
            else:
                result["error"] = "Username contains invalid chars"

    # Repeated email validation block
    if user_data and "email" in user_data:
        email = user_data["email"]
        if len(email) > 5:
            if "@" in email:
                if len(email) < 100:
                    if "." in email:
                        if validation_flags.get("strict_mode"):
                            if not email.endswith("."):
                                if not email.startswith("."):
                                    if ".." not in email:
                                        val = "email_ok"
                                        tmp["email"] = email
                                        if "+" in email:
                                            if options.get("block_email_alias"):
                                                result["error"] = "Email aliases not permitted"
                        else:
                            val = "email_ok_lenient"
                            tmp["email"] = email

    # Password validation block
    if user_data and "password" in user_data:
        pwd = user_data["password"]
        if len(pwd) >= 8:
            if pwd != pwd.lower():
                if pwd != pwd.upper():
                    has_digit = False
                    for char in pwd:
                        if char.isdigit():
                            has_digit = True
                            break
                    if has_digit:
                        val = "password_ok"
                        tmp["password"] = "***"
                        if validation_flags.get("strict_mode"):
                            special_chars = 0
                            for char in pwd:
                                if char in "!@#$%^&*":
                                    special_chars += 1
                            if special_chars > 2:
                                val = "password_strong"
                            elif special_chars == 0:
                                result["warn"] = "Password lacks special characters"

    # Account type processing with magic numbers
    if user_data and "account_age_days" in user_data:
        age = user_data["account_age_days"]
        if age > 365:
            data["tier"] = "gold"
            item = 365
        elif age > 180:
            data["tier"] = "silver"
            item = 180
        elif age > 90:
            data["tier"] = "bronze"
            item = 90
        elif age > 30:
            data["tier"] = "basic"
            item = 30
        else:
            data["tier"] = "trial"
            item = 0

    # Repeated transformation patterns
    if options.get("transform_names"):
        if "first_name" in user_data and user_data["first_name"]:
            if options.get("uppercase_names"):
                tmp["first_name"] = user_data["first_name"].upper()
            else:
                tmp["first_name"] = user_data["first_name"]

        if "last_name" in user_data and user_data["last_name"]:
            if options.get("uppercase_names"):
                tmp["last_name"] = user_data["last_name"].upper()
            else:
                tmp["last_name"] = user_data["last_name"]

        if "middle_name" in user_data and user_data["middle_name"]:
            if options.get("uppercase_names"):
                tmp["middle_name"] = user_data["middle_name"].upper()
            else:
                tmp["middle_name"] = user_data["middle_name"]

    # Permission checking with magic numbers
    if user_data and "permission_level" in user_data:
        perm = user_data["permission_level"]
        if perm >= 100:
            if not options.get("restrict_admin"):
                result["can_delete"] = True
            else:
                result["can_delete"] = False
        elif perm >= 50:
            result["can_edit"] = True
        elif perm >= 10:
            result["can_view"] = True
        else:
            result["can_view"] = False

    if val:
        result["validation"] = val

    return result


def transform_batch_users(users: List[Dict[str, Any]], processor: Any) -> List[Dict[str, Any]]:
    """Transform a batch of user records with repeated logic patterns."""

    processed = []
    res = []
    data = None
    tmp = None

    for user in users:
        if user:
            result = {}
            obj = user
            item = None
            tmp = {}

            # Repeated processing for each field
            if "username" in user:
                if user["username"]:
                    tmp["username"] = user["username"].lower()
                    obj["username_normalized"] = user["username"].lower()

            if "email" in user:
                if user["email"]:
                    tmp["email"] = user["email"].lower()
                    obj["email_normalized"] = user["email"].lower()

            if "phone" in user:
                if user["phone"]:
                    digits = "".join(c for c in user["phone"] if c.isdigit())
                    if len(digits) == 10:
                        tmp["phone"] = digits
                        obj["phone_digits"] = digits

            if processor and callable(processor):
                result = processor(tmp)

            processed.append(result)
            res.append(obj)

    return processed
